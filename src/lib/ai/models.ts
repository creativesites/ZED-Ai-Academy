import "server-only";

// Gemini model per AI task. Override one task with GEMINI_MODEL_<TASK> (e.g. GEMINI_MODEL_LESSON_CONTENT),
// or every text task with GEMINI_MODEL_DEFAULT. Env overrides take effect without a code deploy.

export type AiTask =
  | "tutor" | "practiceStudio" | "editBlock" | "siteIntelligence" | "brandingAssistant" // interactive, latency-sensitive
  | "lessonContent" | "curriculum" | "courseBlueprint" | "quiz" | "practiceExercise" | "practiceScoring" // quality-sensitive generation
  | "teacherAuthoring" // ZAI Teacher Phase 1 objective extraction, flow drafting & revision
  | "tutorTurn" | "tutorReport" // ZAI Tutor text reasoning
  | "evalLearnerSim" | "evalJudge" // ZAI Teacher Phase 3 Simulation Lab learner simulator & rubric judge
  | "memoryExtract" // post-session learner memory summariser (cheap, async)
  | "tutorSummary" // rolling in-session summary of turns beyond the context window (cheap, async; P2-06)
  | "tutorLive" | "tutorTts" | "tutorTranscribe" // ZAI Tutor audio models (not text models)
  | "embedding" // Course-wide pgvector semantic search (768-d Matryoshka)
  | "image";

export const DEFAULT_MODELS: Record<AiTask, string> = {
  tutor: "gemini-3.5-flash-lite",
  practiceStudio: "gemini-3.5-flash-lite",
  editBlock: "gemini-3.5-flash-lite",
  siteIntelligence: "gemini-3.5-flash-lite",
  brandingAssistant: "gemini-3.5-flash-lite",
  lessonContent: "gemini-3.8-flash",
  curriculum: "gemini-3.8-flash",
  courseBlueprint: "gemini-3.8-flash",
  quiz: "gemini-3.8-flash",
  practiceExercise: "gemini-3.8-flash",
  practiceScoring: "gemini-3.8-flash",
  teacherAuthoring: "gemini-3.8-flash",
  tutorTurn: "gemini-3.8-flash",
  tutorReport: "gemini-3.8-flash",
  evalLearnerSim: "gemini-3.5-flash-lite",
  evalJudge: "gemini-3.8-flash",
  memoryExtract: "gemini-3.5-flash-lite",
  tutorSummary: "gemini-3.5-flash-lite",
  tutorLive: "gemini-3.8-live",
  tutorTts: "gemini-3.8-flash-lite-tts",
  tutorTranscribe: "gemini-3.5-transcribe",
  embedding: "gemini-embedding-001",
  image: "gemini-3.1-flash-image-preview",
};

// Tasks served by a model family that the text-wide default must never override:
// image generation, embeddings, Live audio, TTS and transcription. Each still honours its own GEMINI_MODEL_<TASK> override.
const NON_TEXT_TASKS: ReadonlySet<AiTask> = new Set<AiTask>([
  "image",
  "embedding",
  "tutorLive",
  "tutorTts",
  "tutorTranscribe",
]);

function envValue(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function modelFor(task: AiTask): string {
  const snake = task.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
  const fallback = NON_TEXT_TASKS.has(task) ? undefined : envValue("GEMINI_MODEL_DEFAULT");
  return envValue(`GEMINI_MODEL_${snake}`) ?? fallback ?? DEFAULT_MODELS[task];
}

// Backups when the configured model is not available to this key (404), rejects the request (400) or is down
// (5xx): stable models that support the same structured output and speech. Auth and quota errors are not retried,
// since another model would fail the same way (see call-core.ts). Override a chain with GEMINI_FALLBACKS_<TASK>
// (comma-separated; an empty value means no fallback).
const TEXT_FALLBACKS = ["gemini-3.5-flash-lite", "gemini-2.5-flash"];
const TTS_FALLBACKS = ["gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"];
const EMBEDDING_FALLBACKS = ["text-embedding-004"];

export function fallbacksFor(task: AiTask): string[] {
  const snake = task.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
  const override = process.env[`GEMINI_FALLBACKS_${snake}`];
  if (override !== undefined) return override.split(",").map((m) => m.trim()).filter(Boolean);
  if (task === "tutorTts") return TTS_FALLBACKS;
  if (task === "embedding") return EMBEDDING_FALLBACKS;
  // Transcription has its own fallback (the turn model with a transcription prompt); image and Live have none.
  if (NON_TEXT_TASKS.has(task)) return [];
  return TEXT_FALLBACKS;
}
