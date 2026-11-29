import "server-only";
import { LIVE_NEW_SESSION_WINDOW_MS, LIVE_TOKEN_TTL_MS, mintGeminiLiveToken } from "@/lib/ai/gemini/live";
import { modelFor } from "@/lib/ai/models";
import { createServiceClient } from "@/lib/supabase/server";
import { liveToolDeclarations } from "../events.ts";
import { ttsCachePath } from "../audio.ts";
import { applyPronunciationGlossary, type PronunciationEntry } from "../pronunciation.ts";
import { createInFlightDeduplicator, MAX_TTS_TEXT_CHARS } from "../tts-dedup.ts";
import { normalizeTtsVoice } from "../tts-guard.ts";
import { synthesizeSpeechWav } from "./gemini-models.ts";
import { recordUsage } from "./usage.ts";

// Tutor model calls that need the database: the Supabase TTS cache and the Live token. The model calls themselves
// go through `aiCall` (src/lib/ai/call.ts) via gemini-models.ts; the Live token is minted by the Gemini-specific
// src/lib/ai/gemini/live.ts. Nothing here is unit tested (no keys in the build environment).

export { generateReportJson, generateTurnJson, streamTurnJson, transcribeLearnerAudio } from "./gemini-models.ts";
export { LIVE_NEW_SESSION_WINDOW_MS, LIVE_TOKEN_TTL_MS };

export const TTS_BUCKET = "tutor-tts-cache";

export type SynthesizedSpeech = {
  url: string;
  cached: boolean;
  model: string;
  totalTokens?: number;
};

export type InlineOrCachedSpeech = SynthesizedSpeech & {
  /** Base64-encoded WAV returned on cache misses so browsers play immediately without waiting for Storage upload + CDN GET. */
  audioBase64?: string;
  /** True only for the caller that initiated an uncached synthesis (responsible for background upload + usage metering). */
  leader: boolean;
  /** Idempotent background uploader for `tutor-tts-cache`. No-op on cache hits. */
  persistCache: () => Promise<void>;
};

type InFlightSpeechItem = {
  url: string;
  cached: boolean;
  model: string;
  totalTokens?: number;
  wav?: Buffer;
  persistCache: () => Promise<void>;
};

const speechDeduplicator = createInFlightDeduplicator<InFlightSpeechItem>();

/**
 * Low-latency TTS synthesis: checks the Supabase Storage CDN (`HEAD`) first; on a miss, coalesces concurrent
 * requests for the same `(model, voice, text)` and returns inline WAV bytes immediately while allowing the
 * caller to upload to `tutor-tts-cache` asynchronously via `after()`.
 */
export async function synthesizeInlineOrCachedSpeech(text: string, voice: string): Promise<InlineOrCachedSpeech> {
  const supabase = createServiceClient();
  const model = modelFor("tutorTts");
  const path = ttsCachePath(model, voice, text);
  const url = supabase.storage.from(TTS_BUCKET).getPublicUrl(path).data.publicUrl;

  const { value, leader } = await speechDeduplicator.run(path, async () => {
    const hit = await fetch(url, { method: "HEAD" }).then((r) => r.ok).catch(() => false);
    if (hit) {
      return {
        url,
        cached: true,
        model,
        persistCache: async () => undefined,
      };
    }

    const speech = await synthesizeSpeechWav(text, voice);
    let uploadPromise: Promise<void> | null = null;
    const persistCache = () => {
      if (!uploadPromise) {
        uploadPromise = (async () => {
          const { error } = await supabase.storage.from(TTS_BUCKET).upload(path, speech.wav, {
            contentType: "audio/wav",
            upsert: true,
          });
          if (error) throw new Error(`TTS cache upload failed: ${error.message}`);
        })();
      }
      return uploadPromise;
    };

    return {
      url,
      cached: false,
      model,
      totalTokens: speech.totalTokens,
      wav: speech.wav,
      persistCache,
    };
  });

  return {
    url: value.url,
    cached: value.cached,
    model: value.model,
    totalTokens: value.totalTokens,
    ...(value.wav ? { audioBase64: value.wav.toString("base64") } : {}),
    leader,
    persistCache: value.persistCache,
  };
}

/**
 * Speech for one line, cached in the tutor-tts-cache bucket under sha256(model + voice + text).
 * A cache hit costs nothing. A miss calls TTS, wraps the raw PCM in a WAV header and uploads it.
 */
export async function synthesizeCachedSpeech(text: string, voice: string): Promise<SynthesizedSpeech> {
  const speech = await synthesizeInlineOrCachedSpeech(text, voice);
  if (!speech.cached) {
    await speech.persistCache();
  }
  return {
    url: speech.url,
    cached: speech.cached,
    model: speech.model,
    totalTokens: speech.totalTokens,
  };
}

/**
 * Background TTS cache warmer used while streaming `say` events or returning opening turns.
 * Shares in-flight synthesis with `/api/tutor/tts` and meters exactly once when this warmer is the leader.
 */
export async function warmTutorLineTts(input: {
  text: string;
  voiceName: string | null | undefined;
  glossary?: readonly PronunciationEntry[] | null;
  companyId: string;
  userId: string;
  sessionId: string | null;
}): Promise<void> {
  try {
    const raw = input.text.trim();
    if (!raw) return;
    const spokenText = applyPronunciationGlossary(raw, input.glossary ?? []).trim();
    if (!spokenText || spokenText.length > MAX_TTS_TEXT_CHARS) return;
    const voice = normalizeTtsVoice(input.voiceName);
    const speech = await synthesizeInlineOrCachedSpeech(spokenText, voice);
    if (!speech.cached && speech.leader) {
      await Promise.all([
        speech.persistCache().catch((err) => console.warn("[tutor/tts] warm cache upload failed:", err)),
        recordUsage({
          companyId: input.companyId,
          userId: input.userId,
          sessionId: input.sessionId,
          model: speech.model,
          kind: "tts",
          units: speech.totalTokens ?? spokenText.length,
          unit: speech.totalTokens ? "tokens" : "characters",
        }).catch((err) => console.warn("[tutor/tts] warm usage log failed:", err)),
      ]);
    }
  } catch (err) {
    console.warn("[tutor/tts] background warm failed:", err);
  }
}

/**
 * Single-use ephemeral token for a Gemini Live session, locked to the tutor's model and config.
 * The client connects with apiKey = token and httpOptions.apiVersion = 'v1alpha' (see the SDK docs).
 */
export async function mintLiveToken(input: {
  systemInstruction: string;
  voiceName: string;
  /** The session's skill pack, so Live only gets the tools that pack is taught. */
  skillPack?: string | null;
}): Promise<{ token: string; liveModel: string; expireTime: string }> {
  return mintGeminiLiveToken({
    systemInstruction: input.systemInstruction,
    voiceName: input.voiceName,
    tools: liveToolDeclarations(input.skillPack ?? undefined),
  });
}
