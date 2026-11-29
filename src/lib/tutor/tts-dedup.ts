// Pure in-flight deduplicator and base64 audio helpers for low-latency TTS.
// Zero I/O and zero "@/" or "node:*" imports so it runs in both browser and node:test.

export type DeduplicatedRun<T> = {
  value: T;
  /** True only for the caller that started this in-flight task (responsible for cache upload / metering). */
  leader: boolean;
};

/**
 * Coalesces concurrent async calls with the same key so server stream warm-up and
 * incoming `/api/tutor/tts` requests share a single Gemini TTS synthesis call.
 * Once settled (resolved or rejected), the key is removed so later calls re-check the cache.
 */
export function createInFlightDeduplicator<T>() {
  const inflight = new Map<string, Promise<T>>();

  return {
    get size(): number {
      return inflight.size;
    },
    async run(key: string, task: () => Promise<T>): Promise<DeduplicatedRun<T>> {
      const existing = inflight.get(key);
      if (existing) {
        const value = await existing;
        return { value, leader: false };
      }

      const promise = task();
      inflight.set(key, promise);
      try {
        const value = await promise;
        return { value, leader: true };
      } finally {
        if (inflight.get(key) === promise) {
          inflight.delete(key);
        }
      }
    },
  };
}

/** Maximum text length accepted by `/api/tutor/tts`. */
export const MAX_TTS_TEXT_CHARS = 600;

/**
 * Decodes a base64-encoded WAV payload into a standalone Uint8Array<ArrayBuffer> suitable for `new Blob([bytes])`.
 * Returns null when the input is empty or invalid base64.
 */
export function decodeBase64Audio(base64: string | null | undefined): Uint8Array<ArrayBuffer> | null {
  if (typeof base64 !== "string") return null;
  const trimmed = base64.trim();
  if (!trimmed) return null;

  try {
    if (typeof atob === "function") {
      const binary = atob(trimmed);
      if (binary.length === 0) return null;
      const bytes = new Uint8Array(new ArrayBuffer(binary.length));
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    }
    if (typeof Buffer !== "undefined") {
      const buf = Buffer.from(trimmed, "base64");
      if (buf.byteLength === 0) return null;
      const bytes = new Uint8Array(new ArrayBuffer(buf.byteLength));
      bytes.set(buf);
      return bytes;
    }
    return null;
  } catch {
    return null;
  }
}
