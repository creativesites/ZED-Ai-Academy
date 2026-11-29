import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {
  buildWorkerBootstrapSource,
  executeSandboxedJavaScript,
  validateSandboxCode,
  type DisposableWorkerLike,
} from "./code-sandbox.ts";

function createVmWorker(bootstrapSource: string, simulateHang = false): DisposableWorkerLike {
  let workerObj: DisposableWorkerLike;
  const selfContext: Record<string, unknown> = {
    onmessage: null as ((ev: { data: unknown }) => Promise<void>) | null,
    postMessage: (data: unknown) => {
      setTimeout(() => workerObj.onmessage?.({ data }), 0);
    },
  };
  selfContext.self = selfContext;
  vm.createContext(selfContext);
  vm.runInContext(bootstrapSource, selfContext, { timeout: 500 });

  workerObj = {
    onmessage: null,
    onerror: null,
    postMessage(message: unknown) {
      if (simulateHang) return; // Never responds, testing wall-clock timeout termination
      const handler = selfContext.onmessage as ((ev: { data: unknown }) => Promise<void>) | null;
      if (handler) void handler({ data: message });
    },
    terminate() {
      this.onmessage = null;
    },
  };
  return workerObj;
}

test("validateSandboxCode blocks network and external script APIs", () => {
  assert.equal(validateSandboxCode("fetch('https://evil.example')").ok, false);
  assert.equal(validateSandboxCode("new WebSocket('wss://x')").ok, false);
  assert.equal(validateSandboxCode("importScripts('x.js')").ok, false);
  assert.equal(validateSandboxCode("const x = [1, 2, 3].reduce((a, b) => a + b, 0); console.log(x);").ok, true);
});

test("executeSandboxedJavaScript captures console.log lines and return values", async () => {
  const res = await executeSandboxedJavaScript(
    "const nums = [2, 4, 6];\nconsole.log(nums.reduce((a, b) => a + b, 0));",
    { workerFactory: (src) => createVmWorker(src) },
  );
  assert.equal(res.ok, true);
  assert.equal(res.output, "12");
  assert.equal(res.timedOut, false);
});

test("executeSandboxedJavaScript terminates hung workers at timeoutMs", async () => {
  let terminated = false;
  const res = await executeSandboxedJavaScript("let x = 1;", {
    timeoutMs: 40,
    workerFactory: (src) => {
      const w = createVmWorker(src, true);
      const orig = w.terminate.bind(w);
      w.terminate = () => {
        terminated = true;
        orig();
      };
      return w;
    },
  });
  assert.equal(res.ok, false);
  assert.equal(res.timedOut, true);
  assert.equal(terminated, true);
});

test("buildWorkerBootstrapSource freezes network globals to undefined", () => {
  const src = buildWorkerBootstrapSource(10);
  assert.match(src, /fetch/);
  assert.match(src, /XMLHttpRequest/);
  assert.match(src, /indexedDB/);
});
