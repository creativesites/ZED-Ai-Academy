import { test } from "node:test";
import assert from "node:assert/strict";
import { createInFlightDeduplicator, decodeBase64Audio } from "./tts-dedup.ts";

test("createInFlightDeduplicator coalesces concurrent calls and marks only the first caller as leader", async () => {
  const dedup = createInFlightDeduplicator<string>();
  let executions = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });

  const task = async () => {
    executions += 1;
    await gate;
    return "https://cdn.example/audio.wav";
  };

  const p1 = dedup.run("key-1", task);
  const p2 = dedup.run("key-1", task);
  const p3 = dedup.run("key-2", async () => "other");

  assert.equal(dedup.size, 2);
  release();

  const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
  assert.equal(executions, 1);
  assert.deepEqual(r1, { value: "https://cdn.example/audio.wav", leader: true });
  assert.deepEqual(r2, { value: "https://cdn.example/audio.wav", leader: false });
  assert.deepEqual(r3, { value: "other", leader: true });
  assert.equal(dedup.size, 0);
});

test("createInFlightDeduplicator removes settled or failed entries so subsequent calls run fresh", async () => {
  const dedup = createInFlightDeduplicator<number>();
  await assert.rejects(
    () =>
      dedup.run("boom", async () => {
        throw new Error("tts network down");
      }),
    /tts network down/,
  );
  assert.equal(dedup.size, 0);

  const retry = await dedup.run("boom", async () => 42);
  assert.deepEqual(retry, { value: 42, leader: true });
});

test("decodeBase64Audio decodes WAV bytes accurately and rejects empty inputs", () => {
  const original = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4]); // "RIFF" + 4 bytes
  const encoded = Buffer.from(original).toString("base64");
  const decoded = decodeBase64Audio(encoded);
  assert.ok(decoded);
  assert.deepEqual([...decoded], [...original]);

  assert.equal(decodeBase64Audio(""), null);
  assert.equal(decodeBase64Audio("   "), null);
  assert.equal(decodeBase64Audio(null), null);
  assert.equal(decodeBase64Audio(undefined), null);
});
