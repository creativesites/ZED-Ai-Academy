import type { TutorEvent } from "./events.ts";
import type { TutorReportContent } from "./report-model.ts";

// The six public showcase scenarios, in code (no database): five general-tutor disciplines across
// AI, software engineering, business, mathematics, and healthcare, plus one language scene (Mandarin).
// Each has a persona, the beats and target items the live demo API uses as prompt context, and a
// scripted turn sequence for the zero-cost "Watch demo" mode. Pure data: relative imports only,
// no React, so node:test can check it directly.

export const DEMO_SCENARIO_KEYS = [
  "ai-prompt-lab",
  "python-debug",
  "business-pitch",
  "math-exam-prep",
  "health-intake",
  "zh-tea-house",
] as const;
export type DemoScenarioKey = (typeof DEMO_SCENARIO_KEYS)[number];

export const DEMO_SCENES = [
  "Scene_Studio",
  "Scene_Cafe",
  "Scene_Rooftop",
  "Scene_Classroom",
  "Scene_Clinic",
  "Scene_TeaHouse",
] as const;
export type DemoScene = (typeof DEMO_SCENES)[number];

/** Keys of the Rive cast resolved via personaPreset() in the client. */
export type DemoPresetKey = "tinashe" | "banda" | "amina" | "chanda" | "tendai" | "lin";

export type DemoBeat = { id: string; goal: string; targetItems?: string[] };

export type DemoTargetItem = { text: string; pron?: string; meaning?: string };

export type DemoPersona = {
  id: string;
  name: string;
  displayName: string;
  languages: string[];
  preset: DemoPresetKey;
  /** Gemini prebuilt voice for TTS. */
  voiceName: string;
  personalityPrompt: string;
};

export type ScriptedDemo = {
  /** What the simulated learner said before each entry in `turns`. null for the opening. */
  learnerLines: (string | null)[];
  /** The teacher's events for each turn: the opening, then one entry per learner line. The last one ends the session. */
  turns: TutorEvent[][];
};

export type DemoScenario = {
  key: DemoScenarioKey;
  /** Subject/discipline category displayed in the showcase picker. */
  field?: string;
  /** Short setting label for the scene card. */
  place?: string;
  title: string;
  /** One line for the picker card. */
  blurb: string;
  goal: string;
  level: string;
  language: "en" | "zh" | "es" | "fr";
  skillPack: "general-tutor" | "language-zh" | "language-es" | "language-fr";
  maxMinutes: number;
  allowedModes: ("voice" | "text")[];
  scene: DemoScene;
  persona: DemoPersona;
  beats: DemoBeat[];
  targetItems: DemoTargetItem[];
  /** Extra role instructions for the prompt (used for simulations and strict rubrics). */
  roleNotes?: string;
  /** Two colours for the picker thumbnail accent bar. */
  thumb: { from: string; to: string };
  scripted: ScriptedDemo;
  /** The report shown at the end of the scripted demo. */
  scriptedReport: TutorReportContent;
};

export const DEMO_MAX_MINUTES = 6;

const TINASHE: DemoPersona = {
  id: "coach-tinashe",
  name: "Coach Tinashe",
  displayName: "Coach Tinashe",
  languages: ["en"],
  preset: "tinashe",
  voiceName: "Puck",
  personalityPrompt:
    "You are Coach Tinashe, a sharp, encouraging AI systems educator who coaches professionals on writing reliable, structured prompts for real workplace workflows. You give concise critiques, highlight missing constraints, and use the Teaching Board to show before-and-after improvements.",
};

const BANDA: DemoPersona = {
  id: "mentor-banda",
  name: "Mentor Banda",
  displayName: "Mentor Banda",
  languages: ["en"],
  preset: "banda",
  voiceName: "Fenrir",
  personalityPrompt:
    "You are Mentor Banda, a calm senior software engineer who teaches Python debugging by guiding learners to trace state step by step instead of handing them the answer. You praise clear reasoning and put short code snippets on the Teaching Board.",
};

const AMINA: DemoPersona = {
  id: "advisor-amina",
  name: "Advisor Amina",
  displayName: "Advisor Amina",
  languages: ["en"],
  preset: "amina",
  voiceName: "Aoede",
  personalityPrompt:
    "You are Advisor Amina, a pragmatic corporate strategy and finance mentor who prepares founders and sales teams for executive pitches. You push for concrete metrics, unit economics, and crisp closing asks.",
};

const CHANDA: DemoPersona = {
  id: "prof-chanda",
  name: "Prof. Chanda",
  displayName: "Prof. Chanda",
  languages: ["en"],
  preset: "chanda",
  voiceName: "Leda",
  personalityPrompt:
    "You are Prof. Chanda, a patient mathematics educator who breaks quadratic equations and exam word problems into calm, repeatable steps on the Teaching Board. You check sign mistakes gently and celebrate each unlocked step.",
};

const TENDAI: DemoPersona = {
  id: "nurse-tendai",
  name: "Nurse Tendai",
  displayName: "Nurse Tendai",
  languages: ["en"],
  preset: "tendai",
  voiceName: "Charon",
  personalityPrompt:
    "You are Nurse Tendai, an experienced nurse who runs clinical communication training simulations. In this scene you play the patient, Mr Mwansa, and stay in character.",
};

const LIN: DemoPersona = {
  id: "lin-laoshi",
  name: "Lín Lǎoshī",
  displayName: "Lín Lǎoshī",
  languages: ["zh", "en"],
  preset: "lin",
  voiceName: "Kore",
  personalityPrompt:
    "You are Lín Lǎoshī, a patient, warm Mandarin teacher who runs a quiet tea house. You are precise about tones, encouraging, and never rush the learner.",
};

const AI_PROMPT_LAB: DemoScenario = {
  key: "ai-prompt-lab",
  field: "AI & Automation",
  place: "Prompt Studio",
  title: "Structuring a reliable AI prompt",
  blurb: "Turn a vague workplace request into a repeatable prompt with role, context, constraints, and output format.",
  goal: "Upgrade a vague prompt by adding a role, audience constraints, and a structured output format.",
  level: "Applied AI · All teams",
  language: "en",
  skillPack: "general-tutor",
  maxMinutes: DEMO_MAX_MINUTES,
  allowedModes: ["voice", "text"],
  scene: "Scene_Studio",
  persona: TINASHE,
  beats: [
    { id: "diagnose", goal: "Spot what is missing from a vague prompt.", targetItems: ["role", "constraints", "output format"] },
    { id: "rewrite", goal: "Rewrite the prompt with clear role, context, and length limit.", targetItems: ["Act as", "under 120 words", "bullet points"] },
    { id: "verify", goal: "Add a guardrail so the AI does not invent facts.", targetItems: ["only use the notes provided"] },
  ],
  targetItems: [
    { text: "Role + Audience", meaning: "Tells the model whose perspective and tone to adopt" },
    { text: "Concrete Constraints", meaning: "Word count, exclusions, and must-include details" },
    { text: "Output Schema", meaning: "Exact structure such as bullets, JSON, or a 3-row table" },
    { text: "Grounding Guardrail", meaning: "Prevents fabricated numbers or unsupported claims" },
  ],
  roleNotes:
    "Coach the learner to improve a real workplace prompt for summarizing a client meeting. Keep turns concise, put frameworks on the Teaching Board, and challenge vague wording kindly.",
  thumb: { from: "#075BEB", to: "#0B2545" },
  scripted: {
    learnerLines: [
      null,
      "It doesn't say who the summary is for or what format to use.",
      "Act as a project manager. Summarize these notes into three bullet points under 120 words for our executive team.",
      "Only use facts from the meeting notes, and list any open questions separately.",
    ],
    turns: [
      [
        { type: "gesture", name: "wave" },
        { type: "mood", mood: "warm", intensity: 80 },
        {
          type: "show_board",
          kind: "steps",
          title: "The 4-Part Prompt Blueprint",
          items: [
            "1. Role & audience (who is writing, for whom)",
            "2. Task & context (what source data to use)",
            "3. Output format & length limit",
            "4. Grounding guardrail (no invented facts)",
          ],
          revealed: 2,
        },
        {
          type: "say",
          text: "Welcome to Prompt Studio. I'm Coach Tinashe. Suppose a colleague types: 'Summarize this meeting.' Why does that prompt usually disappoint?",
        },
        {
          type: "listen",
          expect: "It misses the audience and output format",
          hint: "Think about what the AI has to guess when a prompt is one line.",
        },
      ],
      [
        { type: "gesture", name: "nod" },
        { type: "mood", mood: "happy" },
        { type: "advance_scene", beat: "rewrite" },
        {
          type: "show_board",
          kind: "compare",
          title: "Vague vs. Production Prompt",
          rows: [
            ["Weak Prompt", "Strong Prompt"],
            ["Summarize this meeting.", "Role + Audience + Format + Limit"],
          ],
        },
        {
          type: "say",
          text: "Spot on. Without an audience or format, the model guesses. Try rewriting it with a clear role, a three-bullet format, and a word limit.",
        },
        {
          type: "listen",
          expect: "Act as a project manager and summarize into three bullet points under 120 words",
          hint: "Start with 'Act as...' and specify exact bullets and length.",
        },
      ],
      [
        { type: "gesture", name: "explain" },
        { type: "mood", mood: "curious" },
        { type: "note_mistake", said: "No grounding constraint included yet", correct: "Add 'Only use facts from the notes'", category: "completeness" },
        {
          type: "show_card",
          item: {
            text: "Grounding Guardrail",
            meaning: "Tell the model what to do when information is missing",
          },
        },
        {
          type: "say",
          text: "Much sharper! One gap left: what stops the model from inventing a deadline that wasn't in the notes? Add one grounding rule.",
        },
        {
          type: "listen",
          expect: "Only use facts from the meeting notes",
          hint: "Restrict the AI strictly to the provided source text.",
        },
      ],
      [
        { type: "gesture", name: "celebrate" },
        { type: "mood", mood: "proud" },
        { type: "advance_scene", beat: "verify" },
        {
          type: "say",
          text: "That is a production-ready prompt. Clear role, tight length, and zero hallucination room. Great work!",
        },
        {
          type: "end_session",
          summary:
            "You diagnosed a vague prompt, rebuilt it with role, audience, and length constraints, and added a grounding guardrail to prevent hallucinated facts.",
        },
      ],
    ],
  },
  scriptedReport: {
    scores: { fluency: 84, accuracy: 86, vocabulary: 82, task: 94 },
    strengths: [
      "You immediately identified missing audience and output format constraints.",
      "Your rewritten prompt combined a clear role, exact bullet count, and a 120-word cap.",
    ],
    mistakes: [
      {
        said: "First rewrite omitted a grounding rule",
        correct: "Include 'Only use facts from the notes provided'",
        category: "completeness",
        note: "Always instruct the model how to handle missing data in business workflows.",
      },
    ],
    nextStep: "Practice adding two short few-shot examples to lock in tone across a 20-document batch.",
  },
};

const PYTHON_DEBUG: DemoScenario = {
  key: "python-debug",
  field: "Software Engineering",
  place: "Code Review Desk",
  title: "Debugging a Python total bug",
  blurb: "Inspect a failing checkout loop on the code board, spot an off-by-one and mutability bug, and verify the fix.",
  goal: "Trace why an order-total function drops the last item and propose a clean Python fix.",
  level: "Intermediate Python",
  language: "en",
  skillPack: "general-tutor",
  maxMinutes: DEMO_MAX_MINUTES,
  allowedModes: ["voice", "text"],
  scene: "Scene_Cafe",
  persona: BANDA,
  beats: [
    { id: "trace", goal: "Identify why range(len(prices) - 1) skips the final item.", targetItems: ["off-by-one", "len(prices)"] },
    { id: "fix", goal: "Propose a clean Pythonic fix using direct iteration or sum().", targetItems: ["for price in prices", "sum(prices)"] },
    { id: "edge", goal: "Check what happens on an empty cart.", targetItems: ["empty list returns 0"] },
  ],
  targetItems: [
    { text: "Off-by-one error", meaning: "Loop stops one element short of the end of the list" },
    { text: "Direct iteration", meaning: "Use 'for price in prices' instead of manual index math" },
    { text: "Edge case check", meaning: "Verify behavior for an empty list [] or negative discount" },
  ],
  roleNotes:
    "Act as a supportive code reviewer guiding a developer through a subtle Python bug. Ask them to trace values before confirming the fix.",
  thumb: { from: "#0F172A", to: "#1D4ED8" },
  scripted: {
    learnerLines: [
      null,
      "range(len(prices) - 1) stops before the last element, so 15 is never added.",
      "We can remove the - 1, or just write total = sum(prices).",
      "If prices is empty, sum([]) safely returns 0 without crashing.",
    ],
    turns: [
      [
        { type: "gesture", name: "wave" },
        { type: "mood", mood: "warm", intensity: 75 },
        {
          type: "show_board",
          kind: "code",
          title: "cart_total.py",
          language: "python",
          text: "def cart_total(prices):\n    total = 0\n    for i in range(len(prices) - 1):\n        total += prices[i]\n    return total\n\n# cart_total([10, 20, 15]) returns 30 instead of 45",
        },
        {
          type: "say",
          text: "Hey, I'm Mentor Banda. Look at cart_total on the board: for [10, 20, 15], it returns 30 instead of 45. Trace the loop—why did 15 disappear?",
        },
        {
          type: "listen",
          expect: "range(len(prices) - 1) skips the last item",
          hint: "Check what indices range(2) actually produces.",
        },
      ],
      [
        { type: "gesture", name: "nod" },
        { type: "mood", mood: "happy" },
        { type: "advance_scene", beat: "fix" },
        {
          type: "say",
          text: "Exact catch—classic off-by-one bug because range() already stops before the upper bound. How would you rewrite this cleanly in Python?",
        },
        {
          type: "show_card",
          item: { text: "Pythonic Iteration", meaning: "Avoid index arithmetic when iterating over every value" },
        },
        {
          type: "listen",
          expect: "Use for price in prices or sum(prices)",
          hint: "Python has a built-in function for summing iterables.",
        },
      ],
      [
        { type: "gesture", name: "think" },
        { type: "mood", mood: "curious" },
        {
          type: "show_board",
          kind: "code",
          title: "Refactored Function",
          language: "python",
          text: "def cart_total(prices):\n    return sum(prices)",
        },
        {
          type: "say",
          text: "Clean and readable! Before we ship it, what happens if a shopper passes an empty list, cart_total([])?",
        },
        {
          type: "listen",
          expect: "sum([]) returns 0 safely",
          hint: "Does sum() raise an error on an empty list?",
        },
      ],
      [
        { type: "gesture", name: "thumbs_up" },
        { type: "mood", mood: "proud" },
        { type: "advance_scene", beat: "edge" },
        {
          type: "say",
          text: "Right—it returns zero cleanly with zero branching needed. You diagnosed, refactored, and checked the edge case like a senior dev.",
        },
        {
          type: "end_session",
          summary:
            "You identified an off-by-one range bug, refactored the loop to sum(prices), and verified empty-input behavior.",
        },
      ],
    ],
  },
  scriptedReport: {
    scores: { fluency: 82, accuracy: 92, vocabulary: 85, task: 96 },
    strengths: [
      "You pinpointed the off-by-one range bound immediately on the first trace.",
      "You proposed built-in sum(prices) and verified the empty-list edge case.",
    ],
    mistakes: [],
    nextStep: "Practice writing a pytest unit test that covers empty carts, negative discounts, and decimal rounding.",
  },
};

const BUSINESS_PITCH: DemoScenario = {
  key: "business-pitch",
  field: "Business & Strategy",
  place: "Executive Briefing",
  title: "Pitching an employee training budget",
  blurb: "Defend a team upskilling proposal to a skeptical CFO with concrete ROI, timeline, and a measurable pilot.",
  goal: "Frame a training budget around business outcomes, address ROI pushback, and propose a 30-day pilot.",
  level: "Leadership & Sales",
  language: "en",
  skillPack: "general-tutor",
  maxMinutes: DEMO_MAX_MINUTES,
  allowedModes: ["voice", "text"],
  scene: "Scene_Rooftop",
  persona: AMINA,
  beats: [
    { id: "hook", goal: "Open with the business bottleneck, not course features.", targetItems: ["onboarding time", "support errors"] },
    { id: "roi", goal: "Tie the cost to a measurable outcome or payback metric.", targetItems: ["payback", "hours saved"] },
    { id: "pilot", goal: "De-risk the decision with a small, measurable 30-day pilot.", targetItems: ["30-day pilot", "success metric"] },
  ],
  targetItems: [
    { text: "Outcome-first opener", meaning: "Lead with revenue, speed, or error reduction" },
    { text: "Unit-economics framing", meaning: "Compare program cost to hours or churn saved" },
    { text: "Low-risk pilot ask", meaning: "Start with one department and clear KPIs" },
  ],
  roleNotes:
    "Role-play a sharp, fair CFO evaluating a staff training budget request. Challenge generic claims gently and reward specific metrics and low-risk pilot proposals.",
  thumb: { from: "#3B1D5E", to: "#C2410C" },
  scripted: {
    learnerLines: [
      null,
      "We need training courses because our staff should learn new AI tools.",
      "New hires currently take six weeks to ramp up; structured training cuts that to three weeks and saves 120 manager hours.",
      "Let's run a 30-day pilot with our 12-person support team and measure ticket resolution speed before scaling.",
    ],
    turns: [
      [
        { type: "gesture", name: "wave" },
        { type: "mood", mood: "warm", intensity: 70 },
        {
          type: "show_board",
          kind: "table",
          title: "Executive Pitch Scorecard",
          rows: [
            ["Pillar", "What the CFO listens for"],
            ["1. Bottleneck", "Cost of doing nothing"],
            ["2. Payback", "Hours, revenue, or error drop"],
            ["3. Pilot", "Small test with 30-day KPI"],
          ],
        },
        {
          type: "say",
          text: "Good afternoon—I'm Advisor Amina playing your CFO. Budgets are tight this quarter. Give me your 20-second case for approving this team training program.",
        },
        {
          type: "listen",
          expect: "Lead with the business problem and measurable impact",
          hint: "Focus on a measurable bottleneck, not just 'learning tools'.",
        },
      ],
      [
        { type: "gesture", name: "oops" },
        { type: "mood", mood: "curious" },
        { type: "note_mistake", said: "Staff should learn new AI tools", correct: "Tie training to ramp-up speed or hours saved", category: "framing" },
        {
          type: "say",
          text: "Hold on—'learning tools' sounds nice, not urgent. What expensive problem does this fix for our operations right now?",
        },
        {
          type: "show_card",
          item: { text: "Cost of Inaction", meaning: "Quantify ramp time, rework, or slow response rates" },
        },
        {
          type: "listen",
          expect: "Cuts onboarding time from six weeks to three and saves manager hours",
          hint: "Put a number on time saved or errors avoided.",
        },
      ],
      [
        { type: "gesture", name: "nod" },
        { type: "mood", mood: "happy" },
        { type: "advance_scene", beat: "roi" },
        {
          type: "say",
          text: "Now you have my attention—120 manager hours is real money. Still, rolling out company-wide on day one feels risky. How do we test this safely?",
        },
        {
          type: "listen",
          expect: "Run a 30-day pilot with one team and track a clear metric",
          hint: "Propose a single-team pilot with one measurable KPI.",
        },
      ],
      [
        { type: "gesture", name: "celebrate" },
        { type: "mood", mood: "proud" },
        { type: "advance_scene", beat: "pilot" },
        {
          type: "say",
          text: "Approved for the 30-day support pilot. You reframed from features to ROI and gave me a clear decision gate.",
        },
        {
          type: "end_session",
          summary:
            "You recovered from a feature-led opener, quantified ramp-time savings, and closed with a low-risk 30-day pilot.",
        },
      ],
    ],
  },
  scriptedReport: {
    scores: { fluency: 78, accuracy: 84, vocabulary: 80, task: 92 },
    strengths: [
      "You pivoted smoothly to concrete operational savings (120 manager hours).",
      "Your 30-day single-team pilot directly addressed executive risk concerns.",
    ],
    mistakes: [
      {
        said: "We need training courses because our staff should learn new AI tools.",
        correct: "Start with the operational bottleneck (6-week ramp time) before naming the solution.",
        category: "framing",
        note: "Decision-makers fund measurable outcomes rather than tool lists.",
      },
    ],
    nextStep: "Rehearse a 15-second answer for 'Why build an internal academy instead of ad-hoc workshops?'",
  },
};

const MATH_EXAM_PREP: DemoScenario = {
  key: "math-exam-prep",
  field: "STEM & Exam Prep",
  place: "Mathematics Classroom",
  title: "Solving quadratic equations step-by-step",
  blurb: "Factor a quadratic equation live on the equation board, catch sign traps, and check both roots.",
  goal: "Factor x² - 5x + 6 = 0, catch sign errors, and verify both solutions.",
  level: "Secondary & University Prep",
  language: "en",
  skillPack: "general-tutor",
  maxMinutes: DEMO_MAX_MINUTES,
  allowedModes: ["voice", "text"],
  scene: "Scene_Classroom",
  persona: CHANDA,
  beats: [
    { id: "pair", goal: "Find two numbers that multiply to +6 and add to -5.", targetItems: ["-2", "-3"] },
    { id: "factor", goal: "Write the factored form (x - 2)(x - 3) = 0.", targetItems: ["(x - 2)(x - 3) = 0"] },
    { id: "solve", goal: "Solve for both roots and double-check by substitution.", targetItems: ["x = 2", "x = 3"] },
  ],
  targetItems: [
    { text: "Product & Sum Rule", meaning: "For x² + bx + c, find p·q = c and p + q = b" },
    { text: "Sign Check", meaning: "A positive product with a negative sum means both factors are negative" },
    { text: "Zero-Product Rule", meaning: "If (x - 2)(x - 3) = 0, then x = 2 or x = 3" },
  ],
  roleNotes:
    "Teach quadratic factoring step by step on the Teaching Board. Never skip straight to the final answer; let the learner find the factor pair and check signs.",
  thumb: { from: "#0E7490", to: "#1E3A8A" },
  scripted: {
    learnerLines: [
      null,
      "2 and 3?",
      "Oh, they both have to be negative: -2 and -3, so (x - 2)(x - 3) = 0.",
      "x = 2 or x = 3.",
    ],
    turns: [
      [
        { type: "gesture", name: "wave" },
        { type: "mood", mood: "warm", intensity: 80 },
        {
          type: "show_board",
          kind: "equation",
          title: "Solve by Factoring",
          text: "x^2 - 5x + 6 = 0",
        },
        {
          type: "say",
          text: "Hello! I'm Prof. Chanda. Look at the equation on the board: x squared minus 5x plus 6 equals zero. What two numbers multiply to positive 6 and add to negative 5?",
        },
        {
          type: "listen",
          expect: "-2 and -3",
          hint: "Watch the minus sign in front of 5x.",
        },
      ],
      [
        { type: "gesture", name: "explain" },
        { type: "mood", mood: "curious" },
        { type: "note_mistake", said: "2 and 3", correct: "-2 and -3", category: "sign_error" },
        {
          type: "show_board",
          kind: "steps",
          title: "Check the Signs",
          items: [
            "Product needed: +6",
            "Sum needed: -5 (2 + 3 gives +5, not -5!)",
            "Two negatives multiply to a positive and add to a negative",
          ],
          revealed: 3,
        },
        {
          type: "say",
          text: "Close! 2 times 3 is 6, but 2 plus 3 is positive 5—we need negative 5. Try flipping both signs and write the factored brackets.",
        },
        {
          type: "listen",
          expect: "(x - 2)(x - 3) = 0",
          hint: "Use -2 and -3 inside the brackets.",
        },
      ],
      [
        { type: "gesture", name: "nod" },
        { type: "mood", mood: "happy" },
        { type: "advance_scene", beat: "factor" },
        {
          type: "show_board",
          kind: "equation",
          title: "Factored Form",
          text: "(x - 2)(x - 3) = 0",
        },
        {
          type: "say",
          text: "Exactly right! Now apply the zero-product rule: what two values of x make this equation zero?",
        },
        {
          type: "listen",
          expect: "x = 2 or x = 3",
          hint: "Set each bracket equal to zero.",
        },
      ],
      [
        { type: "gesture", name: "celebrate" },
        { type: "mood", mood: "proud" },
        { type: "advance_scene", beat: "solve" },
        {
          type: "say",
          text: "Spot on: x = 2 and x = 3. Plugging 2 back in gives 4 - 10 + 6 = 0. You nailed the sign check!",
        },
        {
          type: "end_session",
          summary:
            "You factored x² - 5x + 6 = 0 by correcting a sign trap and solving both roots with the zero-product rule.",
        },
      ],
    ],
  },
  scriptedReport: {
    scores: { fluency: 80, accuracy: 82, vocabulary: 88, task: 95 },
    strengths: [
      "You recovered immediately once prompted to check the sum sign.",
      "You applied the zero-product rule cleanly to find both roots.",
    ],
    mistakes: [
      {
        said: "2 and 3",
        correct: "-2 and -3",
        category: "sign_error",
        note: "When c is positive and b is negative, both factors are negative.",
      },
    ],
    nextStep: "Try factoring x² - x - 12 = 0 where the two factors have opposite signs.",
  },
};

const HEALTH_INTAKE: DemoScenario = {
  key: "health-intake",
  field: "Healthcare Training",
  place: "Clinical Intake Room",
  title: "Taking a patient history",
  blurb: "You play the clinician while Nurse Tendai plays the patient in a structured intake simulation.",
  goal: "Greet the patient, find the reason for the visit, ask about duration, allergies and medication.",
  level: "Clinical Communication",
  language: "en",
  skillPack: "general-tutor",
  maxMinutes: DEMO_MAX_MINUTES,
  allowedModes: ["voice", "text"],
  scene: "Scene_Clinic",
  persona: TENDAI,
  beats: [
    { id: "greet", goal: "Greet the patient and ask the reason for the visit.", targetItems: ["What brings you in today?"] },
    { id: "history", goal: "Ask how long the symptoms have lasted.", targetItems: ["How long have you had these symptoms?"] },
    { id: "safety", goal: "Ask about allergies and medication.", targetItems: ["Do you have any allergies?", "Are you taking any medication?"] },
    { id: "close", goal: "Close politely and thank the patient.", targetItems: ["Thank you for your time."] },
  ],
  targetItems: [
    { text: "What brings you in today?", meaning: "Asks the reason for the visit" },
    { text: "How long have you had these symptoms?", meaning: "Asks about duration" },
    { text: "Do you have any allergies?", meaning: "Asks about allergies" },
    { text: "Are you taking any medication?", meaning: "Asks about medication" },
    { text: "Thank you for your time.", meaning: "Closes the history politely" },
  ],
  roleNotes:
    "This is a training simulation for healthcare communication. The learner plays the nurse taking a patient's history. Tendai plays the patient, Mr Mwansa, who has had a sore throat and a fever for three days. Stay in character as the patient. Do not give medical advice or diagnoses. If the learner asks for medical advice, say the patient is not a doctor and return to taking the history.",
  thumb: { from: "#0F4C5C", to: "#1FA3A0" },
  scripted: {
    learnerLines: [
      null,
      "Good morning, Mr Mwansa. What brings you in today?",
      "How long you have fever?",
      "Do you have any allergies, or take any medication?",
    ],
    turns: [
      [
        { type: "show_text", text: "Training simulation: take a patient history" },
        {
          type: "show_board",
          kind: "steps",
          title: "Patient Intake Checklist",
          items: [
            "Greet & ask reason for visit",
            "Check symptom duration",
            "Ask about allergies & medication",
          ],
          revealed: 1,
        },
        { type: "mood", mood: "concerned", intensity: 60 },
        { type: "say", text: "Good morning. I'm Mr Mwansa. I'm not feeling well today." },
        { type: "show_card", item: { text: "What brings you in today?", meaning: "Asks the reason for the visit" } },
        { type: "listen", expect: "What brings you in today?", hint: "Greet the patient, then ask why they came in." },
      ],
      [
        { type: "gesture", name: "think" },
        { type: "mood", mood: "concerned" },
        { type: "say", text: "I have a sore throat and a fever. I feel very tired." },
        { type: "listen", expect: "How long have you had these symptoms?", hint: "Ask about the duration." },
      ],
      [
        { type: "gesture", name: "explain" },
        { type: "note_mistake", said: "How long you have fever?", correct: "How long have you had a fever?", category: "grammar" },
        { type: "say", text: "Since Monday, so about three days." },
        { type: "show_text", text: "Do you have any allergies?", highlight: ["allergies"] },
        { type: "listen", expect: "Do you have any allergies?", hint: "Ask about allergies before medication." },
      ],
      [
        { type: "gesture", name: "nod" },
        { type: "mood", mood: "warm" },
        { type: "say", text: "No known allergies. I take paracetamol now and then." },
        {
          type: "end_session",
          summary:
            "You took a short history: greeting, reason for the visit, duration, allergies and medication. This was a training simulation, not medical advice.",
        },
      ],
    ],
  },
  scriptedReport: {
    scores: { fluency: 64, accuracy: 70, vocabulary: 72, task: 85 },
    strengths: ["You asked the reason for the visit clearly.", "You covered allergies and medication before closing."],
    mistakes: [
      {
        said: "How long you have fever?",
        correct: "How long have you had a fever?",
        category: "grammar",
        note: "Use the present perfect for symptoms that continue: have you had.",
      },
    ],
    nextStep: "Practise a closing summary, for example: Let me explain what happens next.",
  },
};

const ZH_TEA_HOUSE: DemoScenario = {
  key: "zh-tea-house",
  field: "Language Coaching",
  place: "Tea House",
  title: "Mandarin · Ordering tea & tones",
  blurb: "Our language-pack showcase: greet, order two cups of tea politely, and trace Mandarin tone contours.",
  goal: "Greet the server politely and order two cups of tea with 请.",
  level: "HSK 1 · Mandarin",
  language: "zh",
  skillPack: "language-zh",
  maxMinutes: DEMO_MAX_MINUTES,
  allowedModes: ["voice", "text"],
  scene: "Scene_TeaHouse",
  persona: LIN,
  beats: [
    { id: "greet", goal: "Greet the teacher with 你好.", targetItems: ["你好"] },
    { id: "order", goal: "Order two cups of tea politely with 请 and 两杯.", targetItems: ["请", "茶", "两杯"] },
    { id: "thank", goal: "Say thank you with 谢谢 and close the order.", targetItems: ["谢谢"] },
  ],
  targetItems: [
    { text: "你好", pron: "nǐ hǎo", meaning: "hello" },
    { text: "请", pron: "qǐng", meaning: "please" },
    { text: "茶", pron: "chá", meaning: "tea" },
    { text: "两杯", pron: "liǎng bēi", meaning: "two cups" },
    { text: "谢谢", pron: "xièxie", meaning: "thank you" },
  ],
  thumb: { from: "#4A2F5E", to: "#D97706" },
  scripted: {
    learnerLines: [
      null,
      "nǐ hǎo",
      "请给我一杯茶。",
      "请给我两杯茶，谢谢。",
    ],
    turns: [
      [
        { type: "gesture", name: "wave" },
        { type: "mood", mood: "warm", intensity: 80 },
        {
          type: "show_board",
          kind: "steps",
          title: "Today's Tea House Steps",
          items: ["Greet with 你好 (nǐ hǎo)", "Order two cups: 两杯茶 (liǎng bēi chá)", "Say thank you: 谢谢 (xièxie)"],
          revealed: 1,
        },
        {
          type: "say",
          text: "欢迎来到茶馆！我是林老师。",
          romanization: "Huānyíng lái dào cháguǎn! Wǒ shì Lín lǎoshī.",
          translation: "Welcome to the tea house! I am Teacher Lín.",
        },
        { type: "show_card", item: { text: "你好", pron: "nǐ hǎo", meaning: "hello" } },
        { type: "trace_tone", tones: ["t3", "t3"], labels: ["nǐ", "hǎo"] },
        { type: "say", text: "跟我说：你好。", romanization: "Gēn wǒ shuō: nǐ hǎo.", translation: "Say after me: hello." },
        { type: "listen", expect: "你好", hint: "nǐ hǎo" },
      ],
      [
        { type: "gesture", name: "nod" },
        { type: "mood", mood: "happy" },
        {
          type: "say",
          text: "很好！你的声调很清楚。",
          romanization: "Hěn hǎo! Nǐ de shēngdiào hěn qīngchu.",
          translation: "Very good! Your tones are clear.",
        },
        { type: "trace_tone", tones: ["t2", "t3"], labels: ["ní", "hǎo"] },
        { type: "say", text: "说快的时候，两个三声会变成：ní hǎo。", translation: "Said quickly, two third tones become ní hǎo." },
        {
          type: "say",
          text: "现在点茶。请说：请给我两杯茶。",
          romanization: "Xiànzài diǎn chá. Qǐng shuō: qǐng gěi wǒ liǎng bēi chá.",
          translation: "Now order tea. Say: please give me two cups of tea.",
        },
        { type: "show_card", item: { text: "两杯", pron: "liǎng bēi", meaning: "two cups" } },
        { type: "listen", expect: "请给我两杯茶", hint: "qǐng gěi wǒ liǎng bēi chá" },
      ],
      [
        { type: "gesture", name: "oops" },
        { type: "mood", mood: "curious" },
        { type: "note_mistake", said: "一杯茶", correct: "两杯茶", category: "vocabulary" },
        {
          type: "say",
          text: "差一点！你和朋友两个人，要说两杯。",
          romanization: "Chà yīdiǎn! Nǐ hé péngyou liǎng ge rén, yào shuō liǎng bēi.",
          translation: "Almost! You and a friend, so say two cups.",
        },
        { type: "show_text", text: "请给我两杯茶", highlight: ["两杯"] },
        { type: "listen", expect: "请给我两杯茶", hint: "Use 两杯, not 一杯." },
      ],
      [
        { type: "gesture", name: "celebrate" },
        { type: "mood", mood: "proud" },
        {
          type: "say",
          text: "太好了！两杯茶，谢谢。",
          romanization: "Tài hǎo le! Liǎng bēi chá, xièxie.",
          translation: "Excellent! Two cups of tea, thank you.",
        },
        { type: "show_card", item: { text: "谢谢", pron: "xièxie", meaning: "thank you" } },
        { type: "advance_scene", beat: "thank" },
        {
          type: "end_session",
          summary:
            "You greeted, ordered two cups of tea and said thank you. Next, practise the third-tone change in 你好.",
        },
      ],
    ],
  },
  scriptedReport: {
    scores: { fluency: 62, accuracy: 70, vocabulary: 75, pronunciation: 68, task: 90 },
    strengths: [
      "You greeted with 你好 and kept the tones clear.",
      "You used 请 to make the order polite.",
    ],
    mistakes: [
      { said: "一杯茶", correct: "两杯茶", category: "vocabulary", note: "Two cups is 两杯 (liǎng bēi)." },
      { said: "nǐ hǎo", correct: "ní hǎo", category: "tone", note: "Two third tones: the first becomes a second tone in speech." },
    ],
    nextStep: "Order again at a counter, using 两杯 and ending with 谢谢.",
  },
};

export const DEMO_SCENARIOS: readonly DemoScenario[] = [
  AI_PROMPT_LAB,
  PYTHON_DEBUG,
  BUSINESS_PITCH,
  MATH_EXAM_PREP,
  HEALTH_INTAKE,
  ZH_TEA_HOUSE,
];

export function demoScenario(key: string): DemoScenario | undefined {
  return DEMO_SCENARIOS.find((s) => s.key === key);
}
