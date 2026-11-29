import { test } from "node:test";
import assert from "node:assert/strict";
import { createAsyncEventStream } from "./event-stream-queue.ts";

test("createAsyncEventStream consumes pushed items sequentially across async ticks", async () => {
  const seen: string[] = [];
  const stream = createAsyncEventStream<string>(async (item) => {
    await new Promise((r) => setTimeout(r, 5));
    seen.push(item);
    return true;
  });

  stream.push("say-1");
  await new Promise((r) => setTimeout(r, 12));
  stream.push("board-1");
  stream.push("say-2");

  await stream.finish();
  assert.deepEqual(seen, ["say-1", "board-1", "say-2"]);
});

test("createAsyncEventStream stops consuming remaining items when consumer returns false", async () => {
  const seen: string[] = [];
  const stream = createAsyncEventStream<string>(async (item) => {
    seen.push(item);
    return item !== "end_session";
  });

  stream.push("say-1");
  stream.push("end_session");
  stream.push("say-after-end");

  await stream.finish();
  assert.deepEqual(seen, ["say-1", "end_session"]);
});

test("createAsyncEventStream cancel() unblocks idle stream and drops queued items", async () => {
  const seen: string[] = [];
  const stream = createAsyncEventStream<string>(async (item) => {
    seen.push(item);
    return true;
  });

  const finished = stream.finish();
  // Wait a tick then cancel another idle stream to verify immediate resolution
  await finished;
  assert.deepEqual(seen, []);

  const seen2: string[] = [];
  const stream2 = createAsyncEventStream<string>(async (item) => {
    await new Promise((r) => setTimeout(r, 15));
    seen2.push(item);
    return true;
  });
  stream2.push("first");
  stream2.push("dropped");
  setTimeout(() => stream2.cancel(), 3);
  await stream2.finish();
  assert.deepEqual(seen2, ["first"]);
});
