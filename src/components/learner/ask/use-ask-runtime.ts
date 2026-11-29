"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TutorEvent } from "@/lib/tutor/events";
import {
  expandLegacyDirectives,
  type AskClientTurn,
  type AskHistoryItem,
} from "@/lib/tutor/runtime/ask";
import { streamTutorText } from "@/components/tutor/practice/stream-api";
import type { InteractionAnswer } from "@/components/tutor/practice/api";

// The lesson Ask dock on the Teacher Runtime (P1-06): finds or creates the learner's `ask` session for the lesson,
// loads the conversation from the server (nothing is kept in localStorage), and sends turns through the streaming
// turn endpoint. When the runtime is off or unavailable (flag off, guest, not enrolled, schema not applied) the status
// is "legacy" and the dock keeps its /api/ai/tutor path unchanged.

export type AskMessage =
  | { key: string; role: "user"; text: string }
  | { key: string; role: "assistant"; events: TutorEvent[]; pending?: boolean; failed?: string };

export type AskRuntimeStatus = "checking" | "ready" | "legacy";

export type AskRuntimeHooks = {
  /** A turn was sent (thinking gesture). */
  onTurnStart?: () => void;
  /** One event arrived while the teacher was still writing. */
  onStreamEvent?: (event: TutorEvent) => void;
  /** The turn finished. `streamed` is how many events already arrived through onStreamEvent. */
  onTurnDone?: (events: TutorEvent[], streamed: number) => void;
  onTurnFailed?: () => void;
};

let keySeq = 0;
const nextKey = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(keySeq++).toString(36)}`;

function messagesFromTurns(turns: AskClientTurn[]): AskMessage[] {
  const out: AskMessage[] = [];
  for (const turn of turns) {
    if (turn.learnerText && turn.learnerText.trim()) {
      out.push({ key: `t${turn.idx}-u`, role: "user", text: turn.learnerText });
    }
    out.push({ key: `t${turn.idx}-a`, role: "assistant", events: expandLegacyDirectives(turn.events) });
  }
  return out;
}

type EnsureResponse = { sessionId: string; turns: AskClientTurn[] };

async function ensureAskSession(lessonId: string, restart: boolean): Promise<EnsureResponse | null> {
  try {
    const res = await fetch("/api/tutor/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ lessonId, ...(restart ? { restart: true } : {}) }),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as Partial<EnsureResponse>;
    if (typeof body.sessionId !== "string" || !Array.isArray(body.turns)) return null;
    return { sessionId: body.sessionId, turns: body.turns };
  } catch {
    return null;
  }
}

export type PastAskThreadView = {
  sessionId: string;
  lessonId: string | null;
  lessonTitle: string | null;
  startedAt: string;
  messages: AskMessage[];
};

export function useAskRuntime(input: { courseId?: string; lessonId: string; enabled: boolean } & AskRuntimeHooks) {
  const { courseId, lessonId, enabled } = input;
  // The outcome of the find-or-create call for a lesson. Status is derived, so a lesson change shows "checking"
  // until that lesson's conversation has loaded.
  const [loaded, setLoaded] = useState<{ lessonId: string; ok: boolean } | null>(null);
  const status: AskRuntimeStatus = !enabled
    ? "legacy"
    : loaded?.lessonId !== lessonId
      ? "checking"
      : loaded.ok
        ? "ready"
        : "legacy";
  const [messages, setMessages] = useState<AskMessage[]>([]);
  const [sessionState, setSessionState] = useState<{ lessonId: string; sessionId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<AskHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [viewingPastState, setViewingPastState] = useState<{ forLessonId: string; view: PastAskThreadView } | null>(
    null,
  );
  const sessionId = enabled && sessionState?.lessonId === lessonId ? sessionState.sessionId : null;
  const viewingPast = enabled && viewingPastState?.forLessonId === lessonId ? viewingPastState.view : null;
  const sessionIdRef = useRef<string | null>(null);
  const endedRef = useRef(false);
  const busyRef = useRef(false);
  const hooksRef = useRef<AskRuntimeHooks>(input);
  useEffect(() => {
    hooksRef.current = {
      onTurnStart: input.onTurnStart,
      onStreamEvent: input.onStreamEvent,
      onTurnDone: input.onTurnDone,
      onTurnFailed: input.onTurnFailed,
    };
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    sessionIdRef.current = null;
    endedRef.current = false;
    void ensureAskSession(lessonId, false).then((res) => {
      if (cancelled) return;
      if (res) {
        sessionIdRef.current = res.sessionId;
        setSessionState({ lessonId, sessionId: res.sessionId });
        setMessages(messagesFromTurns(res.turns));
      }
      setLoaded({ lessonId, ok: res !== null });
    });
    return () => {
      cancelled = true;
    };
  }, [lessonId, enabled]);

  const patchAssistant = useCallback((key: string, patch: (m: Extract<AskMessage, { role: "assistant" }>) => AskMessage) => {
    setMessages((prev) => prev.map((m) => (m.key === key && m.role === "assistant" ? patch(m) : m)));
  }, []);

  const send = useCallback(
    async (text: string, interaction?: InteractionAnswer) => {
      const trimmed = text.trim();
      if (!trimmed || busyRef.current) return;
      setViewingPastState(null);
      busyRef.current = true;
      setBusy(true);
      try {
        // The last conversation hit its limit (or was closed elsewhere): continue in a fresh one.
        if (endedRef.current || !sessionIdRef.current) {
          const fresh = await ensureAskSession(lessonId, false);
          if (fresh) {
            sessionIdRef.current = fresh.sessionId;
            setSessionState({ lessonId, sessionId: fresh.sessionId });
            endedRef.current = false;
          }
        }
        const sessionId = sessionIdRef.current;
        const assistantKey = nextKey("a");
        setMessages((prev) => [
          ...prev,
          { key: nextKey("u"), role: "user", text: trimmed },
          { key: assistantKey, role: "assistant", events: [], pending: true },
        ]);
        if (!sessionId) {
          patchAssistant(assistantKey, (m) => ({ ...m, pending: false, failed: "Something went wrong. Please try again." }));
          hooksRef.current.onTurnFailed?.();
          return;
        }

        hooksRef.current.onTurnStart?.();
        let streamed = 0;
        const result = await streamTutorText(sessionId, trimmed, {
          // A checkId from an earlier conversation is unknown to a fresh one: the server then treats it as text.
          ...(interaction ? { interaction } : {}),
          onEvent: (event) => {
            streamed++;
            const expanded = expandLegacyDirectives([event]);
            patchAssistant(assistantKey, (m) => ({ ...m, events: [...m.events, ...expanded] }));
            for (const e of expanded) hooksRef.current.onStreamEvent?.(e);
          },
        });

        if (result.ok) {
          const events = expandLegacyDirectives(result.data.events ?? []);
          patchAssistant(assistantKey, (m) => ({ ...m, events, pending: false }));
          if (result.data.ended) endedRef.current = true;
          hooksRef.current.onTurnDone?.(events, streamed);
          return;
        }

        const notActive = result.failure.kind === "http" && result.failure.status === 409 && /not active/i.test(result.failure.error ?? "");
        if (notActive) endedRef.current = true;
        patchAssistant(assistantKey, (m) => ({
          ...m,
          pending: false,
          failed: notActive
            ? "This conversation has ended. Send your question again to start a new one."
            : result.failure.kind === "http" && result.failure.status === 409
              ? "Another reply was saved at the same time. Try again."
              : "Something went wrong. Please try again.",
        }));
        hooksRef.current.onTurnFailed?.();
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [lessonId, patchAssistant],
  );

  /** Closes the current conversation and starts a new one. False when the server could not. */
  const restart = useCallback(async (): Promise<boolean> => {
    if (busyRef.current) return false;
    const res = await ensureAskSession(lessonId, true);
    if (!res) return false;
    sessionIdRef.current = res.sessionId;
    setSessionState({ lessonId, sessionId: res.sessionId });
    setViewingPastState(null);
    endedRef.current = false;
    setMessages(messagesFromTurns(res.turns));
    return true;
  }, [lessonId]);

  const loadHistory = useCallback(async (): Promise<void> => {
    if (!enabled || !courseId) return;
    setHistoryLoading(true);
    try {
      const qs = new URLSearchParams({ courseId, lessonId });
      const res = await fetch(`/api/tutor/ask?${qs.toString()}`, { credentials: "same-origin" });
      if (!res.ok) return;
      const body = (await res.json()) as { sessions?: unknown };
      if (Array.isArray(body.sessions)) {
        setHistory(body.sessions as AskHistoryItem[]);
      }
    } catch {
      // Best-effort history load
    } finally {
      setHistoryLoading(false);
    }
  }, [courseId, enabled, lessonId]);

  const openHistoryThread = useCallback(
    async (targetSessionId: string): Promise<boolean> => {
      if (targetSessionId === sessionIdRef.current) {
        setViewingPastState(null);
        return true;
      }
      setHistoryLoading(true);
      try {
        const qs = new URLSearchParams({ sessionId: targetSessionId });
        const res = await fetch(`/api/tutor/ask?${qs.toString()}`, { credentials: "same-origin" });
        if (!res.ok) return false;
        const body = (await res.json()) as {
          sessionId?: unknown;
          lessonId?: unknown;
          lessonTitle?: unknown;
          startedAt?: unknown;
          turns?: unknown;
        };
        if (typeof body.sessionId !== "string" || !Array.isArray(body.turns)) return false;
        setViewingPastState({
          forLessonId: lessonId,
          view: {
            sessionId: body.sessionId,
            lessonId: typeof body.lessonId === "string" ? body.lessonId : null,
            lessonTitle: typeof body.lessonTitle === "string" ? body.lessonTitle : null,
            startedAt: typeof body.startedAt === "string" ? body.startedAt : new Date().toISOString(),
            messages: messagesFromTurns(body.turns as AskClientTurn[]),
          },
        });
        return true;
      } catch {
        return false;
      } finally {
        setHistoryLoading(false);
      }
    },
    [lessonId],
  );

  const exitPastThread = useCallback(() => {
    setViewingPastState(null);
  }, []);

  return {
    status,
    sessionId,
    messages,
    busy,
    history,
    historyLoading,
    viewingPast,
    send,
    restart,
    loadHistory,
    openHistoryThread,
    exitPastThread,
  };
}
