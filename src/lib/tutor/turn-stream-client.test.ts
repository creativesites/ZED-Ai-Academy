import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStreamTurnRequestInit, executeTurnStream } from "./turn-stream-client.ts";
import { formatSse, TURN_STREAM_EVENTS } from "./runtime/sse.ts";
import type { TutorEvent } from "./events.ts";

test("buildStreamTurnRequestInit builds JSON for text/interaction and FormData for audio/image", () => {
  const textInit = buildStreamTurnRequestInit({
    kind: "text",
    text: "I choose: A",
    interaction: { id: "chk-1", value: 0 },
  });
  assert.equal(textInit.method, "POST");
  assert.deepEqual(JSON.parse(String(textInit.body)), {
    text: "I choose: A",
    interaction: { id: "chk-1", value: 0 },
  });

  const audioBlob = new Blob([new Uint8Array([1, 2, 3])], { type: "audio/webm" });
  const audioInit = buildStreamTurnRequestInit({ kind: "audio", blob: audioBlob, mimeType: "audio/webm;codecs=opus" });
  assert.ok(audioInit.body instanceof FormData);
  const audioFile = (audioInit.body as FormData).get("audio");
  assert.ok(audioFile instanceof File);
  assert.equal(audioFile.type, "audio/webm");

  const imgFile = new File([new Uint8Array([9, 8, 7])], "notes.png", { type: "image/png" });
  const imgInit = buildStreamTurnRequestInit({ kind: "image", file: imgFile, text: "Check step 2" });
  assert.ok(imgInit.body instanceof FormData);
  assert.equal((imgInit.body as FormData).get("text"), "Check step 2");
  assert.ok((imgInit.body as FormData).get("image") instanceof File);
});

test("executeTurnStream emits SSE events progressively and resolves done body", async () => {
  const encoder = new TextEncoder();
  const sayEvent: TutorEvent = { type: "say", text: "First sentence." };
  const boardEvent: TutorEvent = { type: "show_board", kind: "bullets", items: ["Point 1"] };
  const doneBody = {
    turnIdx: 2,
    contractVersion: 3,
    learnerText: "Spoken question",
    events: [sayEvent, boardEvent],
    ended: false,
    endReason: null,
  };

  const sseBody = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(formatSse(TURN_STREAM_EVENTS.event, sayEvent)));
      controller.enqueue(encoder.encode(formatSse(TURN_STREAM_EVENTS.event, boardEvent)));
      controller.enqueue(encoder.encode(formatSse(TURN_STREAM_EVENTS.done, doneBody)));
      controller.close();
    },
  });

  const streamed: TutorEvent[] = [];
  const result = await executeTurnStream(
    "sess-123",
    { kind: "audio", blob: new Blob(["abc"], { type: "audio/webm" }), mimeType: "audio/webm" },
    {
      onEvent: (ev) => streamed.push(ev),
      fetchImpl: async () =>
        new Response(sseBody, {
          status: 200,
          headers: { "Content-Type": "text/event-stream; charset=utf-8" },
        }),
    },
  );

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.learnerText, "Spoken question");
    assert.equal(result.data.turnIdx, 2);
  }
  assert.deepEqual(streamed, [sayEvent, boardEvent]);
});

test("executeTurnStream surfaces pre-stream HTTP JSON errors and SSE error frames", async () => {
  const preStream = await executeTurnStream(
    "sess-123",
    { kind: "text", text: "Hi" },
    {
      onEvent: () => undefined,
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: "Session is not active" }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        }),
    },
  );
  assert.equal(preStream.ok, false);
  if (!preStream.ok) {
    assert.equal(preStream.failure.kind, "http");
    if (preStream.failure.kind === "http") {
      assert.equal(preStream.failure.status, 409);
    }
  }

  const encoder = new TextEncoder();
  const errStream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        encoder.encode(formatSse(TURN_STREAM_EVENTS.error, { error: "Model timeout", status: 502 })),
      );
      controller.close();
    },
  });

  const midStream = await executeTurnStream(
    "sess-123",
    { kind: "text", text: "Hi" },
    {
      onEvent: () => undefined,
      fetchImpl: async () =>
        new Response(errStream, {
          status: 200,
          headers: { "Content-Type": "text/event-stream" },
        }),
    },
  );
  assert.equal(midStream.ok, false);
  if (!midStream.ok && midStream.failure.kind === "http") {
    assert.equal(midStream.failure.status, 502);
  }
});
