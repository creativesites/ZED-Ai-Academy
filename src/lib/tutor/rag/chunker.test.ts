import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chunkCourseDocument,
  formatCourseRagExcerptsBlock,
  hashChunkContent,
  rankKnowledgeChunksLexically,
  shouldRetrieveCourseRag,
} from "./chunker.ts";

test("chunkCourseDocument splits long course documents with stable content hashes", () => {
  const text = [
    "Gross margin measures how much revenue remains after subtracting direct cost of goods sold (COGS).",
    "Contribution margin additionally subtracts variable selling and delivery expenses per unit.",
    "Break-even units equal fixed monthly overhead divided by contribution margin per unit.",
  ].join("\n\n");

  const chunks = chunkCourseDocument(
    {
      sourceKind: "lesson",
      sourceId: "lesson-1",
      sourceTitle: "Module 2 › Unit Economics",
      text,
    },
    { maxChars: 190, overlapChars: 40 },
  );

  assert.ok(chunks.length >= 2);
  assert.equal(chunks[0]?.chunkIndex, 0);
  assert.equal(hashChunkContent("abc"), hashChunkContent("abc"));
  assert.notEqual(chunks[0]?.contentHash, chunks[1]?.contentHash);
});

test("shouldRetrieveCourseRag skips trivial button taps and accepts real conceptual questions", () => {
  assert.equal(shouldRetrieveCourseRag("Got it"), false);
  assert.equal(shouldRetrieveCourseRag("I choose: Option B"), false);
  assert.equal(shouldRetrieveCourseRag("Next step"), false);
  assert.equal(shouldRetrieveCourseRag("How does contribution margin relate to break-even units?"), true);
});

test("rankKnowledgeChunksLexically ranks matching course chunks and excludes current lessonId", () => {
  const chunks = [
    ...chunkCourseDocument({
      sourceKind: "lesson",
      sourceId: "current-lesson",
      sourceTitle: "Current Lesson",
      text: "Break-even units equal fixed costs divided by contribution margin.",
    }),
    ...chunkCourseDocument({
      sourceKind: "material",
      sourceId: "mat-1",
      sourceTitle: "Pricing Handout",
      text: "Contribution margin per unit is selling price minus variable cost and mobile-money fee.",
    }),
    ...chunkCourseDocument({
      sourceKind: "study_pack",
      sourceId: "pack-1",
      sourceTitle: "Marketing Flashcards",
      text: "Customer acquisition cost measures ad spend divided by new customers.",
    }),
  ];

  const ranked = rankKnowledgeChunksLexically(chunks, "How do we calculate contribution margin with mobile-money fee?", {
    excludeLessonId: "current-lesson",
    limit: 2,
  });

  assert.equal(ranked.length, 1);
  assert.equal(ranked[0]?.sourceTitle, "Pricing Handout");

  const block = formatCourseRagExcerptsBlock(ranked);
  assert.ok(block);
  assert.match(block, /<course_reference_excerpts>/);
  assert.match(block, /Course handout: Pricing Handout/);
});
