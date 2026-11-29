// Browser helper for streamed turns (P1-05): POST /api/tutor/sessions/:id/turn?stream=1 and consume its Server-Sent
// Events. Supports Text (+ interaction), Audio, and Image turns. Never throws, matching ./api.ts.

import type { TutorEvent } from "@/lib/tutor/events";
import { executeTurnStream } from "@/lib/tutor/turn-stream-client";
import type { InteractionAnswer, Result, TurnResponse, TutorTurnRequest } from "./api";

export type StreamTurnOptions = {
  onEvent: (event: TutorEvent) => void;
  signal?: AbortSignal;
  /** P2-04: the answer to a server-held check, graded on the server. */
  interaction?: InteractionAnswer;
};

export function streamTutorTurn(
  sessionId: string,
  input: TutorTurnRequest,
  opts: { onEvent: (event: TutorEvent) => void; signal?: AbortSignal },
): Promise<Result<TurnResponse>> {
  return executeTurnStream(sessionId, input, opts);
}

export function streamTutorText(
  sessionId: string,
  text: string,
  opts: StreamTurnOptions,
): Promise<Result<TurnResponse>> {
  return executeTurnStream(
    sessionId,
    { kind: "text", text, ...(opts.interaction ? { interaction: opts.interaction } : {}) },
    { onEvent: opts.onEvent, signal: opts.signal },
  );
}
