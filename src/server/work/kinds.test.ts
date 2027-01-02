import test from "node:test";
import assert from "node:assert/strict";
import { kindOf, materialType, typeOf } from "./kinds.ts";

test("files are known by their ending", () => {
  assert.equal(typeOf("My Notes.PDF"), "application/pdf");
  assert.equal(typeOf("run.exe"), null);
  assert.equal(typeOf("page.html"), null);
  assert.equal(typeOf("picture.svg"), null);
  assert.equal(typeOf("noending"), null);
  assert.deepEqual(["a.pptx", "a.xlsx", "a.jpeg", "a.mp3", "a.zip", "a"].map(kindOf), ["slides", "sheet", "picture", "audio", "other", "other"]);
  assert.deepEqual((["sheet", "picture", "video", "link"] as const).map(materialType), ["worksheet", "document", "video", "link"]);
});
