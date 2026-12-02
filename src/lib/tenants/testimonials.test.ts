import test from "node:test";
import assert from "node:assert/strict";
import { validateTestimonialInput, platformAuthorRole, academyAuthorRole } from "./testimonials.ts";

test("valid input is normalised", () => {
  const r = validateTestimonialInput({ rating: 4.6, quote: "  Great   course, I use it at work every day now. ", authorTitle: " HR Officer " });
  assert.deepEqual(r, { ok: true, value: { rating: 5, quote: "Great course, I use it at work every day now.", authorTitle: "HR Officer" } });
});

test("rejects bad rating and short or long quotes", () => {
  assert.equal(validateTestimonialInput({ rating: 0, quote: "x".repeat(30) }).ok, false);
  assert.equal(validateTestimonialInput({ rating: 6, quote: "x".repeat(30) }).ok, false);
  assert.equal(validateTestimonialInput({ rating: 5, quote: "too short" }).ok, false);
  assert.equal(validateTestimonialInput({ rating: 5, quote: "x".repeat(601) }).ok, false);
});

test("author roles", () => {
  assert.equal(platformAuthorRole("company_admin"), "owner");
  assert.equal(platformAuthorRole("teacher"), "teacher");
  assert.equal(platformAuthorRole("learner", true), "company");
  assert.equal(platformAuthorRole("learner"), "student");
  assert.equal(academyAuthorRole("learner", true), "owner");
  assert.equal(academyAuthorRole("instructor", false), "teacher");
  assert.equal(academyAuthorRole("learner", false), "student");
});
