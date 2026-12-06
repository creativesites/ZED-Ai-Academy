import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeTenantSite,
  resolveSiteHref,
  sanitizePageSlug,
  validateCustomPageSlug,
} from "../site-builder/types.ts";
import {
  SITE_TEMPLATES,
  buildTemplateFooterConfig,
  buildTemplateHeaderConfig,
  getSiteTemplateById,
} from "../site-builder/templates.ts";

test("sanitizePageSlug normalizes user input cleanly", () => {
  assert.equal(sanitizePageSlug("  Admissions & Tuition 2026! "), "admissions-tuition-2026");
  assert.equal(sanitizePageSlug("About---Us"), "about-us");
});

test("validateCustomPageSlug blocks reserved tenant routes and invalid slugs", () => {
  for (const reserved of ["admin", "courses", "classroom", "dashboard", "practice", "live", "join", "home"]) {
    const res = validateCustomPageSlug(reserved);
    assert.equal(res.ok, false, `Expected "${reserved}" to be rejected`);
  }

  assert.equal(validateCustomPageSlug("").ok, false);
  assert.equal(validateCustomPageSlug("a").ok, false);

  const valid = validateCustomPageSlug("Admissions");
  assert.equal(valid.ok, true);
  assert.equal(valid.slug, "admissions");
});

test("resolveSiteHref scopes relative paths under /academy/[slug] and preserves external URLs", () => {
  assert.equal(resolveSiteHref("zedai", "/"), "/academy/zedai");
  assert.equal(resolveSiteHref("zedai", "/courses"), "/academy/zedai/courses");
  assert.equal(resolveSiteHref("zedai", "about"), "/academy/zedai/about");
  assert.equal(resolveSiteHref("zedai", "/academy/zedai/contact"), "/academy/zedai/contact");
  assert.equal(resolveSiteHref("zedai", "https://example.com"), "https://example.com");
  assert.equal(resolveSiteHref("zedai", "mailto:hi@example.com"), "mailto:hi@example.com");
});

test("normalizeTenantSite defaults safely to legacy engine when DB record is null", () => {
  const site = normalizeTenantSite(null, {
    id: "comp_1",
    name: "Zed AI Academy",
    primary_color: "#075BEB",
  });
  assert.equal(site.site_engine, "legacy");
  assert.equal(site.theme.primaryColor, "#075BEB");
  assert.equal(site.header_config.links.length, 4);
});

test("SITE_TEMPLATES provides 8 genuinely distinct multi-page starter templates", () => {
  assert.equal(SITE_TEMPLATES.length, 8);

  const ids = new Set<string>();
  const homeBlockSignatures = new Set<string>();

  for (const tpl of SITE_TEMPLATES) {
    assert.ok(!ids.has(tpl.id), `Duplicate template id: ${tpl.id}`);
    ids.add(tpl.id);

    const pages = tpl.buildPages("Demo Academy");
    const slugs = pages.map((p) => p.slug);
    assert.deepEqual(slugs, ["home", "courses", "about", "contact"]);

    for (const page of pages) {
      assert.ok(page.data.content.length >= 2, `Template ${tpl.id}/${page.slug} should have multiple blocks`);
    }

    // Verify each template has a distinct homepage layout composition
    const sig = pages[0].data.content.map((b) => b.type).join(">");
    homeBlockSignatures.add(sig);

    const header = buildTemplateHeaderConfig(tpl, "Demo Academy");
    const footer = buildTemplateFooterConfig(tpl, "Demo Academy");
    assert.equal(header.style, tpl.headerStyle);
    assert.equal(footer.style, tpl.footerStyle);
  }

  // Ensure templates are genuinely different layouts, not 1 layout copied 8 times
  assert.ok(homeBlockSignatures.size >= 7, `Expected diverse homepage layouts, got ${homeBlockSignatures.size}`);
  assert.equal(getSiteTemplateById("nonexistent").id, SITE_TEMPLATES[0].id);
});
