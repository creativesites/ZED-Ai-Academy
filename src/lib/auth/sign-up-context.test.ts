import test from "node:test";
import assert from "node:assert/strict";
import { decideSignUp, safeRelativePath } from "./sign-up-context.ts";

test("plain /sign-up goes to the academy picker", () => {
  assert.deepEqual(decideSignUp({}), { kind: "pick-academy" });
  assert.deepEqual(decideSignUp({ role: "student" }), { kind: "pick-academy" });
  assert.deepEqual(decideSignUp({ role: "teacher" }), { kind: "pick-academy" });
});

test("academy owners may sign up on the main domain", () => {
  assert.deepEqual(decideSignUp({ role: "company_admin" }), { kind: "owner" });
});

test("tenant param or academy redirect_url scopes the sign-up", () => {
  assert.deepEqual(decideSignUp({ role: "student", tenant: "creativesites" }), {
    kind: "academy", tenant: "creativesites", role: "student", redirectPath: null,
  });
  const d = decideSignUp({ redirect_url: "/academy/glory/courses/ai-basics" });
  assert.equal(d.kind, "academy");
  assert.equal(d.kind === "academy" && d.tenant, "glory");
});

test("non-academy redirect_url does not scope the sign-up", () => {
  assert.deepEqual(decideSignUp({ redirect_url: "/ai-tutor" }), { kind: "pick-academy" });
});

test("course sign-up without tenant needs a course lookup", () => {
  assert.deepEqual(decideSignUp({ enroll_course: "ai-at-work" }), { kind: "course", courseSlug: "ai-at-work", role: null });
});

test("unsafe redirect paths are dropped", () => {
  assert.equal(safeRelativePath("//evil.com/academy/x"), null);
  assert.equal(safeRelativePath("/\\evil.com"), null);
  assert.equal(safeRelativePath("https://evil.com"), null);
  assert.equal(decideSignUp({ redirect_url: "//evil.com/academy/x" }).kind, "pick-academy");
});

test("bad tenant slugs are ignored", () => {
  assert.equal(decideSignUp({ tenant: "../admin" }).kind, "pick-academy");
});
