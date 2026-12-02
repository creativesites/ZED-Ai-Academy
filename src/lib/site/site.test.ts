import test from "node:test";
import assert from "node:assert/strict";
import { parsePageData, createBlock, youtubeIdFrom, MAX_BLOCKS, BLOCKS, BLOCK_TYPES } from "./blocks.ts";
import { convertV1Home, brandFromV1Template } from "./v1-to-v2.ts";
import { parseBrandKit, readableOn, contrastRatio, normalizeHex, initialsFor } from "./brand.ts";
import { STARTERS, starterPage } from "./starters.ts";
import { hrefFor, formatStat } from "./live.ts";

test("parsePageData never throws and drops unknown or malformed blocks", () => {
  for (const raw of [null, 42, "x", [], { content: "nope" }, { root: 1, content: [null, 1, { type: "evil" }] }]) {
    const page = parsePageData(raw);
    assert.deepEqual(page.content, []);
  }
  const page = parsePageData({ content: [{ type: "hero", props: { title: "Hi" } }, { type: "script", props: {} }] });
  assert.equal(page.content.length, 1);
  assert.equal(page.content[0]!.type, "hero");
});

test("parsePageData caps block count and makes ids unique", () => {
  const content = Array.from({ length: MAX_BLOCKS + 10 }, () => ({ type: "text", props: { id: "same", body: "x" } }));
  const page = parsePageData({ content });
  assert.equal(page.content.length, MAX_BLOCKS);
  assert.equal(new Set(page.content.map((b) => b.props.id)).size, MAX_BLOCKS);
});

test("block schemas strip unsafe URLs and clip long text", () => {
  const page = parsePageData({
    content: [
      { type: "hero", props: { title: "x".repeat(500), image: "javascript:alert(1)", primaryLink: "//evil.com" } },
      { type: "imageText", props: { image: "http://insecure.example/a.png", buttonLink: "/academy/x/join" } },
    ],
  });
  const hero = page.content[0]!.props as Record<string, unknown>;
  assert.equal((hero.title as string).length, 90);
  assert.equal(hero.image, "");
  assert.equal(hero.primaryLink, "");
  const it = page.content[1]!.props as Record<string, unknown>;
  assert.equal(it.image, "");
  assert.equal(it.buttonLink, "/academy/x/join");
});

test("youtubeIdFrom accepts common link shapes only", () => {
  assert.equal(youtubeIdFrom("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeIdFrom("https://youtu.be/dQw4w9WgXcQ?t=3"), "dQw4w9WgXcQ");
  assert.equal(youtubeIdFrom("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeIdFrom("https://vimeo.com/123"), "");
});

test("every block type has editor metadata and creates valid defaults", () => {
  for (const type of BLOCK_TYPES) {
    assert.ok(BLOCKS[type], type);
    const block = createBlock(type);
    const reparsed = parsePageData({ content: [block] });
    assert.equal(reparsed.content[0]!.type, type);
  }
});

test("convertV1Home drops V1 sample content and keeps what the owner wrote", () => {
  const { page } = convertV1Home("Chanda Maths", "modern", {
    hero_title: "Grade 12 maths made simple",
    hero_subtitle: "Empowering learners, professionals, and innovators with modern practical skills and certified excellence.",
    about_text: "Chanda Maths is dedicated to delivering world-class curriculum, hands-on mentorship, and transformative learning experiences.",
    tutor_name: "Lead Instructor",
    tutor_university: "University of Zambia",
    testimonials: [
      { name: "Maureen Chanda", content: "sample" },
      { name: "Real Student", role: "Grade 12", content: "It helped me pass." },
    ],
    faqs: [
      { question: "How do I enroll in Chanda Maths?", answer: "sample" },
      { question: "Do you teach Paper 2?", answer: "Yes." },
    ],
    services: [{ title: "Live Online Classes", subtitle: "sample" }],
    stats_rating: "4.9/5",
  });
  const types = page.content.map((b) => b.type);
  assert.deepEqual(types, ["hero", "stats", "courses", "instructor", "testimonials", "faq", "cta"]);
  const hero = page.content[0]!.props as Record<string, unknown>;
  assert.equal(hero.title, "Grade 12 maths made simple");
  assert.doesNotMatch(String(hero.subtitle), /Empowering learners/);
  const instructor = page.content[3]!.props as Record<string, unknown>;
  assert.equal(instructor.name, "");
  assert.equal(instructor.role, "");
  const t = page.content[4]!.props as { items: { name: string }[] };
  assert.deepEqual(t.items.map((i) => i.name), ["Real Student"]);
  const f = page.content[5]!.props as { items: { question: string }[] };
  assert.deepEqual(f.items.map((i) => i.question), ["Do you teach Paper 2?"]);
});

test("convertV1Home handles empty and broken content", () => {
  for (const raw of [null, undefined, "x", [], {}]) {
    const { page } = convertV1Home("Academy", null, raw);
    assert.ok(page.content.length >= 4);
    assert.equal(page.content[0]!.type, "hero");
  }
});

test("V1 templates map to a brand style", () => {
  assert.equal(brandFromV1Template("dark_mode").mode, "dark");
  assert.equal(brandFromV1Template("elegant").font, "classic");
  assert.equal(brandFromV1Template("unknown").font, "modern");
});

test("brand kit parsing falls back safely", () => {
  const kit = parseBrandKit({ font: "comic", corners: "round", iconUrl: "http://x", social: { x: "https://x.com/a" } });
  assert.equal(kit.font, "modern");
  assert.equal(kit.corners, "round");
  assert.equal(kit.iconUrl, "");
  assert.equal(kit.social.x, "https://x.com/a");
  assert.equal(parseBrandKit("garbage").mode, "light");
});

test("colour helpers pick readable text", () => {
  assert.equal(readableOn("#075BEB"), "#FFFFFF");
  assert.equal(readableOn("#FFC400"), "#09152B");
  assert.ok(contrastRatio("#FFFFFF", "#000000") > 20);
  assert.equal(normalizeHex("bad"), "#075BEB");
  assert.equal(initialsFor("Chanda Maths Academy"), "CM");
});

test("starters build valid pages", () => {
  for (const s of STARTERS) {
    const page = parsePageData(starterPage(s.id, "Test Academy"));
    assert.ok(page.content.length >= 3, s.id);
  }
});

test("links and stat formatting", () => {
  const ctx = { academy: { id: "1", name: "A", slug: "abc", logoUrl: null, primaryColor: "#075BEB" }, pages: [] };
  assert.equal(hrefFor(ctx, "join"), "/academy/abc/join");
  assert.equal(hrefFor(ctx, "contact"), "/academy/abc#contact");
  assert.equal(hrefFor({ ...ctx, pages: [{ slug: "contact", title: "Contact" }] }, "contact"), "/academy/abc/contact");
  assert.equal(formatStat(1240), "1.2k+");
  assert.equal(formatStat(128), "128");
});

import { signShareToken, verifyShareToken, SHARE_TTL_MS } from "./share-token.ts";

test("share preview tokens are bound to academy, page and expiry", () => {
  const now = 1_700_000_000_000;
  const t = signShareToken("secret", "org_1", "about", now);
  assert.equal(verifyShareToken("secret", t, "org_1", "about", now + 1000), true);
  assert.equal(verifyShareToken("secret", t, "org_2", "about", now), false);
  assert.equal(verifyShareToken("secret", t, "org_1", "", now), false);
  assert.equal(verifyShareToken("other", t, "org_1", "about", now), false);
  assert.equal(verifyShareToken("secret", t, "org_1", "about", now + SHARE_TTL_MS + 1), false);
  const [body] = t.split(".");
  assert.equal(verifyShareToken("secret", `${body}.AAAA`, "org_1", "about", now), false);
  assert.equal(verifyShareToken("secret", "garbage", "org_1", "about", now), false);
  assert.equal(verifyShareToken("", t, "org_1", "about", now), false);
});
