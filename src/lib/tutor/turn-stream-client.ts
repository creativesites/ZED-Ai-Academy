// Pure SSE client for streamed Tutor turns (`POST /api/tutor/sessions/:id/turn?stream=1`).
// Supports JSON text (+ graded interaction), multipart audio, and multipart image turns.
// Pure (relative `.ts` imports only; `fetch` injectable) so `npm run test:tutor` exercises all paths.

import type { TutorEvent } from "./events.ts";
import { parseTutorErrorBody, type TutorFailure } from "./client-errors.ts";
import { uploadMimeType } from "./recording.ts";
import { createSseParser, TURN_STREAM_EVENTS, type SseMessage } from "./runtime/sse.ts";

export type StreamInteractionAnswer = { id: string; value: number | string | Array<number | string> };

export type StreamTurnPayload =
  | { kind: "text"; text: string; interaction?: StreamInteractionAnswer }
  | { kind: "audio"; blob: Blob; mimeType: string }
  | { kind: "image"; file: File; text?: string };

export type StreamTurnResponseData = {
  turnIdx: number;
  contractVersion?: number;
  learnerText: string | null;
  events: TutorEvent[];
  ended: boolean;
  endReason: "time_box" | "turn_limit" | "model_end" | null;
};

export type StreamResult<T> = { ok: true; data: T } | { ok: false; failure: TutorFailure };

export type ExecuteTurnStreamOptions = {
  onEvent: (event: TutorEvent) => void;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
};

export function buildStreamTurnRequestInit(
  input: StreamTurnPayload,
  signal?: AbortSignal,
): RequestInit {
  if (input.kind === "text") {
    return {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify(
        input.interaction ? { text: input.text, interaction: input.interaction } : { text: input.text },
      ),
      credentials: "same-origin",
      signal,
    };
  }

  const form = new FormData();
  if (input.kind === "image") {
    form.append("image", input.file, input.file.name || "work.jpg");
    if (input.text && input.text.trim()) form.append("text", input.text.trim());
  } else {
    const type = uploadMimeType(input.mimeType || input.blob.type);
    form.append("audio", new File([input.blob], `turn.${type.split("/")[1] ?? "webm"}`, { type }));
  }

  return {
    method: "POST",
    headers: { Accept: "text/event-stream" },
    body: form,
    credentials: "same-origin",
    signal,
  };
}

export async function executeTurnStream(
  sessionId: string,
  input: StreamTurnPayload,
  opts: ExecuteTurnStreamOptions,
): Promise<StreamResult<StreamTurnResponseData>> {
  const fetchFn = opts.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await fetchFn(
      `/api/tutor/sessions/${encodeURIComponent(sessionId)}/turn?stream=1`,
      buildStreamTurnRequestInit(input, opts.signal),
    );
  } catch {
    return { ok: false, failure: { kind: "network" } };
  }

  // Errors before the stream starts (auth, ownership, inactive session, payload size) return plain JSON.
  if (!res.ok || !res.body || !(res.headers.get("content-type") ?? "").includes("text/event-stream")) {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    if (res.ok) return { ok: true, data: body as StreamTurnResponseData };
    return { ok: false, failure: { kind: "http", status: res.status, ...parseTutorErrorBody(body) } };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseParser();
  let outcome: StreamResult<StreamTurnResponseData> | null = null;

  const handle = (messages: SseMessage[]) => {
    for (const message of messages) {
      let data: unknown;
      try {
        data = JSON.parse(message.data);
      } catch {
        continue;
      }
      if (message.event === TURN_STREAM_EVENTS.event) {
        if (data && typeof data === "object" && typeof (data as { type?: unknown }).type === "string") {
          try {
            opts.onEvent(data as TutorEvent);
          } catch {
            // A UI callback error must never drop the turn.
          }
        }
      } else if (message.event === TURN_STREAM_EVENTS.done) {
        outcome = { ok: true, data: data as StreamTurnResponseData };
      } else if (message.event === TURN_STREAM_EVENTS.error) {
        const status =
          typeof (data as { status?: unknown })?.status === "number"
            ? (data as { status: number }).status
            : 502;
        outcome = { ok: false, failure: { kind: "http", status, ...parseTutorErrorBody(data) } };
      }
    }
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      handle(parser.push(decoder.decode(value, { stream: true })));
    }
    handle(parser.push(decoder.decode()));
    handle(parser.flush());
  } catch {
    // Connection dropped or aborted mid-stream.
  }

  return outcome ?? { ok: false, failure: { kind: "network" } };
}
