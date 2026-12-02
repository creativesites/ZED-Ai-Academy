# Site Studio V2 (academy websites)

Academy owners build their public site from **sections** (blocks) styled by a **brand kit**.
Replaces the V1 template homepage (`home_template` + `home_content`, `src/lib/templates`).

## Where things live

| Piece | Path |
|---|---|
| Block registry: schemas, editor fields, metadata | `src/lib/site/blocks.ts` |
| Brand kit: fonts, corners, colour maths, theme vars | `src/lib/site/brand.ts` |
| Live data types, links | `src/lib/site/live.ts` |
| Hide-when-empty rules | `src/lib/site/visibility.ts` |
| Starter layouts, About/Contact templates | `src/lib/site/starters.ts` |
| V1 → V2 converter | `src/lib/site/v1-to-v2.ts` |
| Server loaders (live data, pages, public site, admin) | `src/lib/site/server/*` |
| Renderer (public site and editor preview) | `src/components/site/SiteRenderer.tsx`, `blocks/*` |
| Editor | `src/components/site-studio/*` |
| Settings hub, brand kit, profile | `src/app/(academy)/academy/[domain]/admin/settings/**`, `src/components/tenant/settings/*` |
| Server actions | `src/actions/site.ts` |
| Migrations | `supabase/migrations/20261202000000_site_studio_v2.sql`, `20261202010000_staff_code_attempts.sql` |

## Data

- `companies.brand` (jsonb): font, corners, light/dark, icon, tagline, description, contact, social.
  `logo_url` and `primary_color` stay as columns.
- `companies.site_version`: `2` renders V2; set `1` for one academy to roll back to the V1 template.
- `academy_pages`: one row per page (`''` home, `about`, `contact`) with `draft`, `published`, `seo`.
- `academy_page_versions`: a snapshot per publish, latest 20 kept.

Page JSON is Puck-compatible (`{ root: { props }, content: [{ type, props }] }`) so the editor can
move to Puck later without a data migration. Puck was evaluated and not adopted for now: its
package depends on `@puckeditor/cli@latest` (resolves to a canary) and ships happy-dom and a second
Tiptap at runtime, and our mobile editor replaces most of its UI. The editor uses dnd-kit.

## Rules

- Only owner, company admin or super admin can edit the brand or website (`requireSiteAdmin`).
- Every save goes through `parsePageData`: unknown blocks dropped, strings clipped, URLs limited
  to https (links may also be internal paths, mailto, tel), YouTube ids only, 40 blocks, 200 KB.
- No sample content is ever shown publicly. Live blocks with nothing to show are hidden; stats show
  only from 10 (courses from 2).
- An academy with no saved homepage renders one converted from its V1 content (or the Solo tutor
  starter), so nothing goes blank after the migration.
- Staff can view a draft at `/academy/<slug>?preview=1`.
- Share links (Page settings → Share a preview) show the saved draft to anyone for 7 days:
  `?share=<token>`, an HMAC over academy id, page and expiry (`src/lib/site/share-token.ts`).
  Set `SITE_PREVIEW_SECRET` to sign them with a dedicated secret; otherwise one is derived from
  the service role key. Changing the secret invalidates every outstanding link.

## Tests

`npm run test:site`
