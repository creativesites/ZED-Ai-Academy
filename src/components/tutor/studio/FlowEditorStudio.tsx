"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  ExternalLink,
  FlaskConical,
  History,
  Layers,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { Teacher } from "@/components/tutor/avatar/Teacher";
import { DEFAULT_PERSONA_LOOK } from "@/components/tutor/avatar/types";
import { TutorSession } from "@/components/tutor/practice/TutorSession";
import { FlowStoryboard } from "@/components/tutor/studio/FlowStoryboard";
import { FlowVersionsPanel } from "@/components/tutor/studio/FlowVersionsPanel";
import { SimulationLabPanel } from "@/components/tutor/studio/SimulationLabPanel";
import { createTeacherPreviewClient } from "@/components/tutor/studio/previewClient";
import { decideFlowPublishGate } from "@/lib/tutor/authoring/approvals";
import type { DraftedFlow, FlowDiffEntry, FlowStep } from "@/lib/tutor/authoring/flow";
import type { PreviewFlowPayload } from "@/lib/tutor/authoring/preview";
import { AUTHORING_TEMPLATES, type AuthoringTemplateId } from "@/lib/tutor/authoring/templates";
import { SCENE_ARTBOARDS, type SceneArtboard } from "@/lib/tutor/rive-driver";
import {
  ALL_SKILL_PACKS,
  SCENARIO_STYLES,
  type ScenarioStyle,
  type SkillPack,
} from "@/lib/tutor/scenario";
import { TUTOR_STYLE_LABELS } from "@/lib/tutor/tutor-session-block";
import {
  upsertScenario,
  type PersonaRecord,
  type ScenarioRecord,
} from "@/actions/tutor-authoring";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const SKILL_PACK_LABELS: Record<SkillPack, string> = {
  "language-zh": "Mandarin Chinese (tones & pinyin)",
  "language-es": "Spanish (register & pronunciation)",
  "language-fr": "French (liaison & vowels)",
  "language-bem": "Bemba — Ichibemba (local Zambian)",
  "language-ny": "Nyanja — Chinyanja (local Zambian)",
  "language-tog": "Tonga — Chitonga (local Zambian)",
  "health-sim": "Healthcare / Clinical Simulation",
  "ai-practitioner": "Applied AI & Prompt Engineering",
  "coding-mentor": "Coding & Debugging Mentor",
  "business-case": "Business & Finance Case Coach",
  "general-tutor": "General Course Tutor",
};

const SCENE_LABELS: Record<SceneArtboard, string> = {
  Scene_TeaHouse: "Tea House",
  Scene_Cafe: "Café",
  Scene_Rooftop: "Rooftop",
  Scene_Clinic: "Clinic",
  Scene_Classroom: "Classroom",
  Scene_Studio: "Studio",
};

const EXAM_TEMPLATES: Array<{
  label: string;
  title: string;
  goal: string;
  skillPack: SkillPack;
  style: ScenarioStyle;
  scene: SceneArtboard;
  level: string;
  maxMinutes: number;
  beats: Array<{ id: string; goal: string }>;
  targetItems: Array<{ text: string; pron?: string; meaning?: string }>;
}> = [
  {
    label: "HSKK Beginner (Mandarin)",
    title: "HSKK Beginner Oral Check: Self-Introduction & Daily Routine",
    goal: "Answer short personal questions clearly with accurate tones and complete HSK1-2 sentences.",
    skillPack: "language-zh",
    style: "oral_check",
    scene: "Scene_TeaHouse",
    level: "HSK1",
    maxMinutes: 6,
    beats: [
      { id: "beat-1", goal: "Greet the learner and ask their name and where they are from." },
      { id: "beat-2", goal: "Ask two short questions about their daily routine or favourite food." },
      { id: "beat-3", goal: "Give brief encouraging tone feedback and close the oral check." },
    ],
    targetItems: [
      { text: "你好，我叫…", pron: "nǐ hǎo, wǒ jiào...", meaning: "Hello, my name is..." },
      { text: "我每天…", pron: "wǒ měitiān...", meaning: "Every day I..." },
      { text: "谢谢老师", pron: "xièxie lǎoshī", meaning: "Thank you, teacher" },
    ],
  },
  {
    label: "DELE A1 Oral (Spanish)",
    title: "DELE A1 Role-Play: Ordering at a Café",
    goal: "Greet the server politely, order a drink and snack, and ask for the bill using A1 Spanish.",
    skillPack: "language-es",
    style: "oral_check",
    scene: "Scene_Cafe",
    level: "A1",
    maxMinutes: 6,
    beats: [
      { id: "beat-1", goal: "Welcome the learner to the café and ask what they would like." },
      { id: "beat-2", goal: "Confirm their order and offer a small follow-up choice." },
      { id: "beat-3", goal: "Handle the bill and polite goodbye." },
    ],
    targetItems: [
      { text: "Quisiera un café, por favor", pron: "kee-SYEH-rah oon kah-FEH", meaning: "I would like a coffee, please" },
      { text: "La cuenta, por favor", pron: "lah KWEHN-tah", meaning: "The bill, please" },
    ],
  },
  {
    label: "DELF A1 Oral (French)",
    title: "DELF A1 Dialogue: At the Bakery",
    goal: "Use polite French (vous), request items at a bakery, and understand the price.",
    skillPack: "language-fr",
    style: "oral_check",
    scene: "Scene_Rooftop",
    level: "A1",
    maxMinutes: 6,
    beats: [
      { id: "beat-1", goal: "Greet with Bonjour and ask what the customer wants." },
      { id: "beat-2", goal: "Respond to their request and state the total price." },
      { id: "beat-3", goal: "Complete the purchase and say Au revoir." },
    ],
    targetItems: [
      { text: "Je voudrais un croissant", pron: "zhuh voo-DREH uhn krwah-SAHN", meaning: "I would like a croissant" },
      { text: "C'est combien ?", pron: "seh kohm-BYEN", meaning: "How much is it?" },
    ],
  },
  {
    label: "Course Concept Walkthrough",
    title: "Guided Concept Check & Interactive Q&A",
    goal: "Walk through the lesson's key concept step by step using quick-tap checkpoints and examples.",
    skillPack: "general-tutor",
    style: "guided_lesson",
    scene: "Scene_Classroom",
    level: "All levels",
    maxMinutes: 8,
    beats: [
      { id: "beat-1", goal: "Introduce the main idea clearly in 2 short sentences." },
      { id: "beat-2", goal: "Check understanding with a multiple-choice question on the board." },
      { id: "beat-3", goal: "Share a real-world example and summarize the takeaway." },
    ],
    targetItems: [],
  },
];

type TargetItemRow = { text: string; pron?: string; meaning?: string };
type StudioTab = "design" | "lab" | "versions";

export function FlowEditorStudio({
  companyId,
  courseId,
  lessonId,
  personas,
  initialScenario,
  onSaved,
  onCancel,
}: {
  companyId: string;
  courseId?: string | null;
  lessonId?: string | null;
  personas: PersonaRecord[];
  initialScenario?: ScenarioRecord | null;
  onSaved: (saved: ScenarioRecord) => void;
  onCancel?: () => void;
}) {
  const effectiveCourseId = courseId ?? initialScenario?.course_id ?? null;
  const effectiveLessonId = lessonId ?? initialScenario?.lesson_id ?? null;

  const [activeTab, setActiveTab] = useState<StudioTab>("design");
  const [title, setTitle] = useState(initialScenario?.title ?? "");
  const [goal, setGoal] = useState(initialScenario?.goal ?? "");
  const [skillPack, setSkillPack] = useState<SkillPack>(
    (initialScenario?.skill_pack as SkillPack) ?? "general-tutor",
  );
  const [personaId, setPersonaId] = useState<string>(
    initialScenario?.persona_id ?? personas[0]?.id ?? "",
  );
  const [style, setStyle] = useState<ScenarioStyle>(initialScenario?.style ?? "guided_lesson");
  const [scene, setScene] = useState<SceneArtboard>(initialScenario?.scene ?? "Scene_Classroom");
  const [level, setLevel] = useState(initialScenario?.level ?? "");
  const [maxMinutes, setMaxMinutes] = useState(initialScenario?.max_minutes ?? 7);
  const [visibility, setVisibility] = useState<"course" | "tenant_library" | "platform">(
    initialScenario?.visibility ?? (effectiveCourseId ? "course" : "tenant_library"),
  );
  // Default new flows to "draft" so creators test or run Simulation Lab before publishing live.
  const [status, setStatus] = useState<"draft" | "published" | "archived">(
    initialScenario?.status ?? "draft",
  );
  const [voiceAllowed, setVoiceAllowed] = useState(
    initialScenario ? initialScenario.allowed_modes.includes("voice") : true,
  );
  const [textAllowed, setTextAllowed] = useState(
    initialScenario ? initialScenario.allowed_modes.includes("text") : true,
  );
  const [beats, setBeats] = useState<FlowStep[]>(
    initialScenario?.beats.length
      ? initialScenario.beats.map((b) => ({
          id: b.id,
          goal: b.goal,
          boardContent: b.boardContent ?? "",
          checkQuestion: b.checkQuestion ?? "",
          ...(b.targetItems?.length ? { targetItems: b.targetItems } : {}),
        }))
      : [
          {
            id: "step-1",
            goal: "Introduce the idea and connect it to everyday life",
            boardContent: "",
            checkQuestion: "",
          },
          {
            id: "step-2",
            goal: "Practise the key concepts with a worked example",
            boardContent: "",
            checkQuestion: "",
          },
          {
            id: "step-3",
            goal: "Check understanding and wrap up",
            boardContent: "",
            checkQuestion: "",
          },
        ],
  );
  const [targetItems, setTargetItems] = useState<TargetItemRow[]>(
    initialScenario?.target_items ?? [],
  );
  const [templateId, setTemplateId] = useState<AuthoringTemplateId>("explain_check");
  const [aiNotes, setAiNotes] = useState("");
  const [isDrafting, setIsDrafting] = useState(false);
  const [isRevising, setIsRevising] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<DraftedFlow | null>(null);
  const [diff, setDiff] = useState<FlowDiffEntry[] | null>(null);

  // Quality gate state
  const [passedEvalRunId, setPassedEvalRunId] = useState<string | null>(null);
  const [previewedByAuthor, setPreviewedByAuthor] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [showOverridePrompt, setShowOverridePrompt] = useState(false);
  const [gateOverrideNote, setGateOverrideNote] = useState("");
  const [isSaving, startSaving] = useTransition();

  const selectedPersona = personas.find((p) => p.id === personaId) ?? null;

  function currentAsDraftedFlow(): DraftedFlow {
    return {
      title: title.trim() || "Untitled flow",
      goal: goal.trim() || "Guide the learner through the key concepts.",
      style,
      scene,
      maxMinutes,
      skillPack,
      steps: beats.length
        ? beats
        : [
            { id: "step-1", goal: "Intro", boardContent: "", checkQuestion: "" },
            { id: "step-2", goal: "Practice", boardContent: "", checkQuestion: "" },
            { id: "step-3", goal: "Check", boardContent: "", checkQuestion: "" },
          ],
      targetItems,
    };
  }

  function applyDraftedFlow(next: DraftedFlow) {
    setTitle(next.title);
    setGoal(next.goal);
    setStyle(next.style);
    setScene(next.scene);
    setMaxMinutes(next.maxMinutes);
    setSkillPack(next.skillPack);
    setBeats(next.steps);
    setTargetItems(next.targetItems);
    setPassedEvalRunId(null);
  }

  const previewClient = useMemo(
    () =>
      effectiveCourseId
        ? createTeacherPreviewClient((): PreviewFlowPayload => ({
            courseId: effectiveCourseId,
            lessonId: effectiveLessonId ?? undefined,
            scenarioId: initialScenario?.id,
            personaId: personaId || null,
            title: title.trim() || "Draft Flow",
            goal: goal.trim() || "Practice key concepts.",
            style,
            scene,
            maxMinutes,
            skillPack,
            steps: beats,
            targetItems,
          }))
        : null,
    [effectiveCourseId, effectiveLessonId, initialScenario?.id, personaId, title, goal, style, scene, maxMinutes, skillPack, beats, targetItems],
  );

  async function handleAiRevise(instruction: string) {
    if (!effectiveCourseId) {
      toast.error("AI revision requires a course context.");
      return;
    }
    const before = currentAsDraftedFlow();
    setIsRevising(true);
    try {
      const res = await fetch("/api/ai/teacher/revise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: effectiveCourseId,
          lessonId: effectiveLessonId ?? undefined,
          flow: before,
          instruction,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        flow?: DraftedFlow;
        diff?: FlowDiffEntry[];
      };
      if (!res.ok || !data.flow) {
        throw new Error(data.error || "Could not revise flow");
      }
      setUndoSnapshot(before);
      setDiff(data.diff ?? []);
      applyDraftedFlow(data.flow);
      toast.success("Flow updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI edit failed");
    } finally {
      setIsRevising(false);
    }
  }

  async function handleAiDraft() {
    if (!effectiveCourseId) {
      toast.error("AI drafting works inside a course or lesson.");
      return;
    }
    setIsDrafting(true);
    try {
      const res = await fetch("/api/ai/generate-tutor-scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: effectiveCourseId,
          lessonId: effectiveLessonId ?? undefined,
          skillPack,
          style,
          level,
          templateId,
          instructions: aiNotes.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        scenario?: {
          title: string;
          goal: string;
          level?: string;
          max_minutes?: number;
          scene?: SceneArtboard;
          beats?: { id: string; goal: string; boardContent?: string; checkQuestion?: string; targetItems?: string[] }[];
          target_items?: TargetItemRow[];
        };
      };
      if (!res.ok || !data.scenario) {
        throw new Error(data.error || "Could not generate scenario");
      }
      setTitle(data.scenario.title);
      setGoal(data.scenario.goal);
      if (data.scenario.level) setLevel(data.scenario.level);
      if (data.scenario.max_minutes) setMaxMinutes(data.scenario.max_minutes);
      if (data.scenario.scene) setScene(data.scenario.scene);
      if (data.scenario.beats?.length) {
        setBeats(
          data.scenario.beats.map((b, idx) => ({
            id: b.id || `step-${idx + 1}`,
            goal: b.goal,
            boardContent: b.boardContent ?? "",
            checkQuestion: b.checkQuestion ?? "",
            ...(b.targetItems?.length ? { targetItems: b.targetItems } : {}),
          })),
        );
      }
      if (data.scenario.target_items?.length) setTargetItems(data.scenario.target_items);
      setPassedEvalRunId(null);
      toast.success("AI drafted your flow!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI generation failed");
    } finally {
      setIsDrafting(false);
    }
  }

  function executeSave(targetStatus: "draft" | "published" | "archived") {
    if (!title.trim() || !goal.trim()) {
      toast.error("Please provide both a title and a learner goal.");
      return;
    }

    const gate = decideFlowPublishGate({
      targetStatus,
      passedEvalRunId,
      previewedByAuthor: previewedByAuthor || initialScenario?.status === "published",
      gateOverrideNote,
    });
    if (!gate.allowed) {
      setShowOverridePrompt(true);
      toast.warning(gate.reason);
      return;
    }

    const allowedModes: ("voice" | "text")[] = [];
    if (voiceAllowed) allowedModes.push("voice");
    if (textAllowed) allowedModes.push("text");
    if (allowedModes.length === 0) allowedModes.push("text");

    const cleanBeats = beats
      .map((b, i) => ({
        id: b.id.trim() || `step-${i + 1}`,
        goal: b.goal.trim(),
        ...(b.boardContent.trim() ? { boardContent: b.boardContent.trim() } : {}),
        ...(b.checkQuestion.trim() ? { checkQuestion: b.checkQuestion.trim() } : {}),
        ...(b.targetItems?.length ? { targetItems: b.targetItems } : {}),
      }))
      .filter((b) => b.goal.length > 0);

    const cleanItems = targetItems
      .map((item) => ({
        text: item.text.trim(),
        ...(item.pron?.trim() ? { pron: item.pron.trim() } : {}),
        ...(item.meaning?.trim() ? { meaning: item.meaning.trim() } : {}),
      }))
      .filter((item) => item.text.length > 0);

    startSaving(async () => {
      try {
        const validEvalUuid =
          passedEvalRunId && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(passedEvalRunId)
            ? passedEvalRunId
            : null;
        const saved = await upsertScenario({
          id: initialScenario?.id,
          companyId,
          courseId: effectiveCourseId,
          lessonId: effectiveLessonId,
          skillPack,
          personaId: personaId || null,
          title: title.trim(),
          goal: goal.trim(),
          beats: cleanBeats,
          targetItems: cleanItems,
          level: level.trim() || null,
          maxMinutes,
          allowedModes,
          scene,
          visibility,
          style,
          status: targetStatus,
          evalRunId: validEvalUuid,
          gateOverrideNote: gate.overrideNote,
        });
        toast.success(
          targetStatus === "published"
            ? `Published "${saved.title}"!`
            : `Saved draft "${saved.title}"`,
        );
        onSaved(saved);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not save scenario");
      }
    });
  }

  return (
    <div className="space-y-4">
      {/* Unified Studio Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("design")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "design"
                ? "bg-ink text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Storyboard &amp; Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("lab")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "lab"
                ? "bg-ink text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Simulation Lab
            {passedEvalRunId && (
              <span className="rounded-full bg-emerald-500 px-1.5 py-0.2 text-[10px] text-white">✓</span>
            )}
          </button>
          {initialScenario?.id && (
            <button
              type="button"
              onClick={() => setActiveTab("versions")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                activeTab === "versions"
                  ? "bg-ink text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Versions
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {previewClient ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPreviewedByAuthor(true);
                setPreviewOpen(true);
              }}
              className="h-8 rounded-xl text-xs font-bold"
            >
              <Play className="mr-1.5 h-3.5 w-3.5 text-brand-text" />
              Test as student
            </Button>
          ) : initialScenario?.id ? (
            <Link
              href={`/practice/${initialScenario.id}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setPreviewedByAuthor(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-input bg-background px-3 text-xs font-bold text-ink shadow-xs hover:bg-accent"
            >
              <ExternalLink className="h-3.5 w-3.5 text-brand-text" />
              Open practice
            </Link>
          ) : null}
        </div>
      </div>

      {activeTab === "design" && (
        <div className="space-y-4">
          {!initialScenario && (
            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Quick-Start Exam &amp; Lesson Templates
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {EXAM_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setTitle(tpl.title);
                      setGoal(tpl.goal);
                      setSkillPack(tpl.skillPack);
                      setStyle(tpl.style);
                      setScene(tpl.scene);
                      setLevel(tpl.level);
                      setMaxMinutes(tpl.maxMinutes);
                      setBeats(
                        tpl.beats.map((b) => ({
                          ...b,
                          boardContent: "",
                          checkQuestion: "",
                        })),
                      );
                      setTargetItems(tpl.targetItems);
                      setPassedEvalRunId(null);
                      toast.success(`Loaded "${tpl.label}" template`);
                    }}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:border-brand/50 hover:bg-brand-soft hover:text-brand-text"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {effectiveCourseId && (
            <div className="space-y-2 rounded-2xl border border-brand/25 bg-brand-soft p-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {AUTHORING_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setTemplateId(tpl.id);
                      setStyle(tpl.style);
                      setScene(tpl.defaultScene);
                      setMaxMinutes(tpl.maxMinutes);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      templateId === tpl.id
                        ? "bg-ink text-white"
                        : "bg-white/80 text-slate-700 hover:bg-white"
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={aiNotes}
                  onChange={(e) => setAiNotes(e.target.value)}
                  placeholder="Optional AI direction (e.g., use Zambian Kwacha SME examples)…"
                  className="bg-white text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={isDrafting}
                  onClick={() => void handleAiDraft()}
                  className="shrink-0 rounded-xl bg-brand text-xs font-bold text-white hover:bg-brand-hover"
                >
                  {isDrafting ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  Draft with AI
                </Button>
              </div>
            </div>
          )}

          {/* Persona + Skill Pack */}
          <div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr] sm:items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Teacher
                  engine="placeholder"
                  variant="bust"
                  persona={selectedPersona?.rive_variant ?? DEFAULT_PERSONA_LOOK}
                  className="h-14 w-14"
                  label={selectedPersona?.display_name ?? selectedPersona?.name ?? "AI Teacher"}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">AI Teacher Persona</Label>
              <select
                value={personaId}
                onChange={(e) => setPersonaId(e.target.value)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-ink"
              >
                {personas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name ?? p.name} ({p.languages.join(", ")})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">Skill Pack</Label>
              <select
                value={skillPack}
                onChange={(e) => setSkillPack(e.target.value as SkillPack)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-ink"
              >
                {ALL_SKILL_PACKS.map((sp) => (
                  <option key={sp} value={sp}>
                    {SKILL_PACK_LABELS[sp]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-bold text-slate-600">Flow Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Pricing for Profit Walkthrough"
                className="text-sm font-semibold"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-bold text-slate-600">Learner Goal</Label>
              <Textarea
                rows={2}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="What should the learner be able to explain, solve, or demonstrate by the end?"
                className="resize-none text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">Teaching Style</Label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as ScenarioStyle)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold"
              >
                {SCENARIO_STYLES.map((st) => (
                  <option key={st} value={st}>
                    {TUTOR_STYLE_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">Scene</Label>
              <select
                value={scene}
                onChange={(e) => setScene(e.target.value as SceneArtboard)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold"
              >
                {SCENE_ARTBOARDS.map((sc) => (
                  <option key={sc} value={sc}>
                    {SCENE_LABELS[sc]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">Duration (min)</Label>
              <Input
                type="number"
                min={1}
                max={30}
                value={maxMinutes}
                onChange={(e) => setMaxMinutes(Math.min(30, Math.max(1, Number(e.target.value) || 7)))}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">Visibility</Label>
              <select
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as "course" | "tenant_library" | "platform")
                }
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold"
              >
                <option value="course">Course lessons</option>
                <option value="tenant_library">Academy Practice Room</option>
                <option value="platform">Platform public</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs">
            <div className="flex items-center gap-4">
              <span className="font-bold text-slate-600">Allowed modes:</span>
              <label className="inline-flex items-center gap-1.5 font-medium text-ink">
                <input
                  type="checkbox"
                  checked={voiceAllowed}
                  onChange={(e) => setVoiceAllowed(e.target.checked)}
                />
                Voice
              </label>
              <label className="inline-flex items-center gap-1.5 font-medium text-ink">
                <input
                  type="checkbox"
                  checked={textAllowed}
                  onChange={(e) => setTextAllowed(e.target.checked)}
                />
                Text
              </label>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs font-semibold text-slate-500">Level:</Label>
              <Input
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="e.g., Beginner / A1"
                className="h-7 w-32 bg-white text-xs"
              />
            </div>
          </div>

          <FlowStoryboard
            steps={beats}
            onStepsChange={(next: FlowStep[]) => {
              setBeats(next);
              setPassedEvalRunId(null);
            }}
            onAiRevise={effectiveCourseId ? handleAiRevise : undefined}
            isRevising={isRevising}
            diff={diff}
            canUndo={Boolean(undoSnapshot)}
            onUndo={() => {
              if (!undoSnapshot) return;
              applyDraftedFlow(undoSnapshot);
              setUndoSnapshot(null);
              setDiff(null);
            }}
            onDismissDiff={() => {
              setDiff(null);
              setUndoSnapshot(null);
            }}
          />

          {/* Target Vocabulary / Phrases */}
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Target Phrases / Flashcards ({targetItems.length})
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setTargetItems((prev) => [...prev, { text: "", pron: "", meaning: "" }])
                }
                className="h-7 rounded-lg text-xs"
              >
                <Plus className="mr-1 h-3 w-3" /> Add Phrase
              </Button>
            </div>
            {targetItems.length > 0 && (
              <div className="space-y-2">
                {targetItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
                    <Input
                      value={item.text}
                      onChange={(e) =>
                        setTargetItems((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, text: e.target.value } : r)),
                        )
                      }
                      placeholder="Word / Phrase"
                      className="bg-white text-xs"
                    />
                    <Input
                      value={item.pron ?? ""}
                      onChange={(e) =>
                        setTargetItems((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, pron: e.target.value } : r)),
                        )
                      }
                      placeholder="Pronunciation"
                      className="bg-white text-xs"
                    />
                    <Input
                      value={item.meaning ?? ""}
                      onChange={(e) =>
                        setTargetItems((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, meaning: e.target.value } : r)),
                        )
                      }
                      placeholder="Meaning"
                      className="bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setTargetItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                      aria-label="Remove phrase"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "lab" && (
        <SimulationLabPanel
          flow={{
            companyId,
            courseId: effectiveCourseId,
            lessonId: effectiveLessonId,
            scenarioId: initialScenario?.id ?? null,
            title,
            goal,
            skillPack,
            level: level.trim() || null,
            maxMinutes,
            beats: beats
              .filter((b) => b.goal.trim().length > 0)
              .map((b, i) => ({ id: b.id || `step-${i + 1}`, goal: b.goal.trim() })),
            targetItems: targetItems.filter((t) => t.text.trim().length > 0),
            personaName: selectedPersona?.display_name ?? selectedPersona?.name ?? undefined,
            personalityPrompt: selectedPersona?.personality_prompt ?? undefined,
            languages: selectedPersona?.languages ?? undefined,
          }}
          onGateEvaluated={({ passedGate, evalRunId }) => {
            setPassedEvalRunId(passedGate ? evalRunId : null);
            if (passedGate) setShowOverridePrompt(false);
          }}
        />
      )}

      {activeTab === "versions" && initialScenario?.id && (
        <FlowVersionsPanel
          scenarioId={initialScenario.id}
          onRestored={(saved) => {
            onSaved(saved);
          }}
        />
      )}

      {/* Publish Gate Override Banner when attempting to publish unverified draft */}
      {showOverridePrompt && !passedEvalRunId && !previewedByAuthor && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 space-y-2 text-xs text-amber-950">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>Simulation Lab has not passed on this revision yet</span>
          </div>
          <p className="text-[11px] text-amber-900">
            Run the <strong>Simulation Lab</strong> tab (or <strong>Test as student</strong>) to verify teaching quality, or enter a brief staff override note to publish right away:
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={gateOverrideNote}
              onChange={(e) => setGateOverrideNote(e.target.value)}
              placeholder="Override reason (e.g., Reviewed beats manually for Cohort A)…"
              className="bg-white text-xs"
            />
            <Button
              type="button"
              size="sm"
              disabled={isSaving || gateOverrideNote.trim().length < 4}
              onClick={() => executeSave("published")}
              className="shrink-0 rounded-xl bg-amber-700 text-xs font-bold text-white hover:bg-amber-800"
            >
              Override &amp; Publish
            </Button>
          </div>
        </div>
      )}

      {/* Unified Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Current status:</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
              status === "published"
                ? "bg-emerald-100 text-emerald-800"
                : status === "archived"
                  ? "bg-slate-200 text-slate-700"
                  : "bg-amber-100 text-amber-800"
            }`}
          >
            {status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => {
              setStatus("draft");
              executeSave("draft");
            }}
            className="rounded-xl font-bold"
          >
            {isSaving && status === "draft" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Save Draft
          </Button>
          <Button
            type="button"
            disabled={isSaving}
            onClick={() => {
              setStatus("published");
              executeSave("published");
            }}
            className="rounded-xl bg-ink px-5 font-bold text-white hover:bg-ink-hover"
          >
            {isSaving && status === "published" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            <Sparkles className="mr-1.5 h-3.5 w-3.5 text-brand-electric" />
            Publish Flow
          </Button>
        </div>
      </div>

      {/* Live "Test as student" Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="flex h-[88vh] max-w-5xl flex-col gap-0 overflow-hidden p-0">
          <DialogTitle className="sr-only">Test AI Teacher as student</DialogTitle>
          <DialogDescription className="sr-only">
            Interactive student preview of your draft flow. No learner progress or report is saved.
          </DialogDescription>
          <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950">
            <span>Student preview — no learner progress or report is saved</span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded px-2 py-0.5 text-amber-800 hover:bg-amber-100"
            >
              Close preview
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            {previewOpen && previewClient && (
              <TutorSession
                origin="lesson"
                lessonId={effectiveLessonId ?? undefined}
                scenarioId={initialScenario?.id}
                scene={scene}
                look={selectedPersona?.rive_variant}
                client={previewClient}
                preview={{
                  teacherName: selectedPersona?.display_name ?? selectedPersona?.name ?? "Tinashe",
                  title: title.trim() || "Draft Flow",
                  goal: goal.trim() || "Practice key concepts.",
                  maxMinutes,
                  modes: ["voice", "text"],
                }}
                onExit={() => setPreviewOpen(false)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
