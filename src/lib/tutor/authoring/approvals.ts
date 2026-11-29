// Pure approval, batch-publish, and Simulation Lab publish-gate rules (Phase 3, Architecture §7.2–7.3).
// Zero I/O and zero "@/" imports so `npm run test:tutor` tests every policy branch.

export type ScenarioPublishStatus = "draft" | "published" | "archived";

/**
 * Determines the initial status of an AI-generated flow (e.g. Course Autopilot or Fix-It).
 * Rule (Architecture §7.2): Anything AI-generated on an already-published course ALWAYS lands as a `draft`
 * so a human educator reviews or simulates it before students see it.
 */
export function resolveAutopilotInitialStatus(input: {
  requestedPublish?: boolean | null;
  courseStatus?: string | null;
}): "draft" | "published" {
  if (input.courseStatus === "published") return "draft";
  return input.requestedPublish === true ? "published" : "draft";
}

/**
 * Filters a course's flows down to genuine drafts eligible for "Publish All Drafts",
 * strictly excluding soft-deleted (`archived` or `archived_at !== null`) and already-published flows.
 */
export function filterPublishableDrafts<
  T extends { status: string; archived_at?: string | null },
>(scenarios: readonly T[]): T[] {
  return scenarios.filter((s) => s.status === "draft" && !s.archived_at);
}

export type PublishGateDecision =
  | {
      allowed: true;
      mode: "not_publishing" | "passed_lab" | "previewed" | "overridden";
      overrideNote: string | null;
    }
  | {
      allowed: false;
      reason: string;
    };

/**
 * Evaluates whether a flow save/status transition to `published` satisfies the quality gate.
 * Saving as `draft` or `archived` is always allowed. Publishing requires either:
 *   1. A passing Simulation Lab run (`passedEvalRunId`),
 *   2. An interactive "Test as student" preview session (`previewedByAuthor`), or
 *   3. An explicit staff override reason (`gateOverrideNote`, >= 4 characters).
 */
export function decideFlowPublishGate(input: {
  targetStatus: ScenarioPublishStatus;
  passedEvalRunId?: string | null;
  previewedByAuthor?: boolean;
  gateOverrideNote?: string | null;
}): PublishGateDecision {
  if (input.targetStatus !== "published") {
    return { allowed: true, mode: "not_publishing", overrideNote: null };
  }

  if (typeof input.passedEvalRunId === "string" && input.passedEvalRunId.trim().length > 0) {
    return { allowed: true, mode: "passed_lab", overrideNote: null };
  }

  if (input.previewedByAuthor === true) {
    return { allowed: true, mode: "previewed", overrideNote: null };
  }

  const trimmedNote = typeof input.gateOverrideNote === "string" ? input.gateOverrideNote.trim() : "";
  if (trimmedNote.length >= 4) {
    return {
      allowed: true,
      mode: "overridden",
      overrideNote: trimmedNote.slice(0, 400),
    };
  }

  return {
    allowed: false,
    reason:
      "Run Simulation Lab, test as student, or provide a short override reason before publishing this flow to learners.",
  };
}
