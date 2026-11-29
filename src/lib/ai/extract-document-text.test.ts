import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { extractTextFromBuffer } from "./extract-text-buffer.ts";

test("extractTextFromBuffer decodes markdown and text files cleanly", () => {
  const buf = Buffer.from("# Algebra Notes\n\nQuadratic   formula: x = -b/2a", "utf8");
  const text = extractTextFromBuffer(buf, "text/markdown", "notes.md");
  assert.match(text, /# Algebra Notes/);
  assert.match(text, /Quadratic formula: x = -b\/2a/);
});

test("extractTextFromBuffer ignores binary image payloads", () => {
  const buf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01]);
  assert.equal(extractTextFromBuffer(buf, "image/png", "photo.png"), "");
});

test("extractTextFromBuffer inflates FlateDecode PDF streams and reads Tj text", () => {
  const pdfContent = "BT /F1 12 Tf 72 720 Td (Hello CS Learn Students) Tj ET";
  const compressed = zlib.deflateSync(Buffer.from(pdfContent, "latin1"));
  const fakePdf = Buffer.concat([
    Buffer.from("%PDF-1.4\n1 0 obj << /Length 99 >>\nstream\n", "latin1"),
    compressed,
    Buffer.from("\nendstream\nendobj\n%%EOF", "latin1"),
  ]);

  const extracted = extractTextFromBuffer(fakePdf, "application/pdf", "slides.pdf");
  assert.equal(extracted, "Hello CS Learn Students");
});
