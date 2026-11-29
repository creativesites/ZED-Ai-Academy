import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decideFlowPublishGate,
  filterPublishableDrafts,
  resolveAutopilotInitialStatus,
} from "./approvals.ts";

test("resolveAutopilotInitialStatus always lands as draft on already-published courses", () => {
  assert.equal(resolveAutopilotInitialStatus({ requestedPublish: true, courseStatus: "published" }), "draft");
  assert.equal(resolveAutopilotInitialStatus({ requestedPublish: true, courseStatus: "draft" }), "published");
  assert.equal(resolveAutopilotInitialStatus({ requestedPublish: false, courseStatus: "draft" }), "draft");
});

test("filterPublishableDrafts excludes archived and already-published scenarios", () => {
  const rows = [
    { id: "1", status: "draft", archived_at: null },
    { id: "2", status: "draft", archived_at: "2026-11-28T00:00:00Z" },
    { id: "3", status: "published", archived_at: null },
    { id: "4", status: "archived", archived_at: "2026-11-28T00:00:00Z" },
  ];
  assert.deepEqual(
    filterPublishableDrafts(rows).map((r) => r.id),
    ["1"],
  );
});

test("decideFlowPublishGate allows drafts, lab passes, author previews, and documented overrides", () => {
  assert.deepEqual(decideFlowPublishGate({ targetStatus: "draft" }), {
    allowed: true,
    mode: "not_publishing",
    overrideNote: null,
  });

  assert.deepEqual(decideFlowPublishGate({ targetStatus: "published", passedEvalRunId: "eval-1" }), {
    allowed: true,
    mode: "passed_lab",
    overrideNote: null,
  });

  assert.deepEqual(decideFlowPublishGate({ targetStatus: "published", previewedByAuthor: true }), {
    allowed: true,
    mode: "previewed",
    overrideNote: null,
  });

  assert.deepEqual(
    decideFlowPublishGate({ targetStatus: "published", gateOverrideNote: "  Reviewed manually with lead instructor  " }),
    {
      allowed: true,
      mode: "overridden",
      overrideNote: "Reviewed manually with lead instructor",
    },
  );

  const blocked = decideFlowPublishGate({ targetStatus: "published", gateOverrideNote: "no" });
  assert.equal(blocked.allowed, false);
});
