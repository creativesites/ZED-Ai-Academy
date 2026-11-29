// Isolated client-side JavaScript sandbox for `fix_the_bug` and `predict_output` board widgets.
// Pure TypeScript (no Node built-ins so Next.js client bundles stay clean). Runs untrusted learner
// snippets inside a disposable Web Worker with network/storage APIs nulled out and a hard wall-clock
// `worker.terminate()` timeout so infinite loops never block the main UI thread.

export type SandboxRunResult = {
  ok: boolean;
  output: string;
  logs: string[];
  returnValue?: string;
  error?: string;
  timedOut: boolean;
  durationMs: number;
};

export interface DisposableWorkerLike {
  onmessage: ((ev: { data: unknown }) => void) | null;
  onerror: ((ev: { message?: string }) => void) | null;
  postMessage(message: unknown): void;
  terminate(): void;
}

export type SandboxOptions = {
  timeoutMs?: number;
  maxCodeChars?: number;
  maxLogLines?: number;
  workerFactory?: (bootstrapSource: string) => DisposableWorkerLike;
};

const DEFAULT_TIMEOUT_MS = 1500;
const DEFAULT_MAX_CODE_CHARS = 4000;
const DEFAULT_MAX_LOG_LINES = 30;

const FORBIDDEN_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\bimportScripts\s*\(/, reason: "External script loading is disabled in the sandbox." },
  { pattern: /\bfetch\s*\(/, reason: "Network requests (fetch) are disabled in the sandbox." },
  { pattern: /\bXMLHttpRequest\b/, reason: "Network requests (XMLHttpRequest) are disabled in the sandbox." },
  { pattern: /\bWebSocket\b/, reason: "WebSockets are disabled in the sandbox." },
  { pattern: /\bnavigator\.sendBeacon\b/, reason: "Network beacons are disabled in the sandbox." },
];

export function validateSandboxCode(code: string, maxChars = DEFAULT_MAX_CODE_CHARS): { ok: true } | { ok: false; error: string } {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "Write some code before running." };
  if (trimmed.length > maxChars) {
    return { ok: false, error: `Code is too long (max ${maxChars} characters).` };
  }
  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.pattern.test(trimmed)) {
      return { ok: false, error: rule.reason };
    }
  }
  return { ok: true };
}

export function formatSandboxValue(val: unknown): string {
  if (val === undefined) return "undefined";
  if (val === null) return "null";
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean" || typeof val === "bigint") {
    return String(val);
  }
  if (val instanceof Error) {
    return `${val.name}: ${val.message}`;
  }
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

/**
 * Generates the self-contained Web Worker script. Shadows network/storage globals in the strict
 * evaluation scope so learner snippets can only compute values and log to the captured console.
 */
export function buildWorkerBootstrapSource(maxLogLines = DEFAULT_MAX_LOG_LINES): string {
  return `"use strict";
const BLOCKED_GLOBALS = [
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
  "importScripts",
  "indexedDB",
  "caches",
  "BroadcastChannel",
  "SharedWorker",
  "Worker"
];
for (const key of BLOCKED_GLOBALS) {
  try {
    Object.defineProperty(self, key, { value: undefined, writable: false, configurable: false });
  } catch {}
}

function fmt(v) {
  if (v === undefined) return "undefined";
  if (v === null) return "null";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "bigint") return String(v);
  if (v instanceof Error) return v.name + ": " + v.message;
  try { return JSON.stringify(v); } catch { return String(v); }
}

self.onmessage = async function(ev) {
  const code = String((ev && ev.data && ev.data.code) || "");
  const logs = [];
  const pushLog = (prefix, args) => {
    if (logs.length >= ${maxLogLines}) return;
    const line = args.map(fmt).join(" ");
    logs.push(prefix ? prefix + line : line);
  };
  const sandboxConsole = {
    log: (...args) => pushLog("", args),
    info: (...args) => pushLog("", args),
    warn: (...args) => pushLog("[warn] ", args),
    error: (...args) => pushLog("[error] ", args),
  };

  try {
    const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
    const fn = new AsyncFunction(
      "console",
      "fetch",
      "XMLHttpRequest",
      "WebSocket",
      "EventSource",
      "importScripts",
      "indexedDB",
      '"use strict";\\n' + code
    );
    const ret = await fn(sandboxConsole, undefined, undefined, undefined, undefined, undefined, undefined);
    self.postMessage({
      ok: true,
      logs,
      returnValue: ret !== undefined ? fmt(ret) : undefined,
    });
  } catch (err) {
    self.postMessage({
      ok: false,
      logs,
      error: err instanceof Error ? err.name + ": " + err.message : String(err),
    });
  }
};`;
}

function createBrowserBlobWorker(bootstrapSource: string): DisposableWorkerLike {
  const blob = new Blob([bootstrapSource], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  const worker = new Worker(url);
  const origTerminate = worker.terminate.bind(worker);
  worker.terminate = () => {
    origTerminate();
    URL.revokeObjectURL(url);
  };
  return worker as unknown as DisposableWorkerLike;
}

export async function executeSandboxedJavaScript(
  code: string,
  options: SandboxOptions = {},
): Promise<SandboxRunResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxLogLines = options.maxLogLines ?? DEFAULT_MAX_LOG_LINES;
  const validation = validateSandboxCode(code, options.maxCodeChars ?? DEFAULT_MAX_CODE_CHARS);
  if (!validation.ok) {
    return {
      ok: false,
      output: "",
      logs: [],
      error: validation.error,
      timedOut: false,
      durationMs: 0,
    };
  }

  const factory =
    options.workerFactory ??
    (typeof Worker !== "undefined" && typeof Blob !== "undefined" ? createBrowserBlobWorker : null);

  if (!factory) {
    return {
      ok: false,
      output: "",
      logs: [],
      error: "Interactive code execution requires a browser Web Worker environment.",
      timedOut: false,
      durationMs: 0,
    };
  }

  const startedAt = Date.now();
  const bootstrap = buildWorkerBootstrapSource(maxLogLines);
  const worker = factory(bootstrap);

  return new Promise<SandboxRunResult>((resolve) => {
    let settled = false;
    const finish = (result: SandboxRunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        worker.terminate();
      } catch {
        // Ignore termination cleanup errors
      }
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({
        ok: false,
        output: "",
        logs: [],
        error: `Execution timed out after ${timeoutMs}ms (possible infinite loop).`,
        timedOut: true,
        durationMs: Date.now() - startedAt,
      });
    }, timeoutMs);

    worker.onmessage = (ev) => {
      const payload = (ev?.data ?? {}) as {
        ok?: boolean;
        logs?: unknown;
        returnValue?: unknown;
        error?: unknown;
      };
      const logs = Array.isArray(payload.logs) ? payload.logs.map((l) => String(l)) : [];
      const returnValue = typeof payload.returnValue === "string" ? payload.returnValue : undefined;
      const combined = [...logs, ...(returnValue !== undefined && logs.length === 0 ? [returnValue] : [])]
        .join("\n")
        .trim();
      finish({
        ok: Boolean(payload.ok),
        output: combined,
        logs,
        ...(returnValue !== undefined ? { returnValue } : {}),
        ...(typeof payload.error === "string" ? { error: payload.error } : {}),
        timedOut: false,
        durationMs: Date.now() - startedAt,
      });
    };

    worker.onerror = (ev) => {
      finish({
        ok: false,
        output: "",
        logs: [],
        error: ev?.message || "Runtime error in code sandbox.",
        timedOut: false,
        durationMs: Date.now() - startedAt,
      });
    };

    worker.postMessage({ code });
  });
}
