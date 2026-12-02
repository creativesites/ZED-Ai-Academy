/** The platform's own tenant (CS Learn's first-party courses). Real Clerk organization; row created by migration 20260526000000. */
export const ZEDAI_TENANT_ID = "org_3LE1qkOTLeS7qWI8FiWW4hGHhvr";
/** Public slug of the flagship academy ("CreativeSites Academy"). Renamed from "zedai" in migration 20261202000000. */
export const FLAGSHIP_TENANT_SLUG = "creativesites";
export const FLAGSHIP_ACADEMY_NAME = "CreativeSites Academy";
export const FLAGSHIP_ACADEMY_PATH = `/academy/${FLAGSHIP_TENANT_SLUG}`;
/** Old slug; `/academy/zedai/*` and `zedai.<root>` redirect to the flagship. */
export const LEGACY_FLAGSHIP_SLUG = "zedai";
/** @deprecated use FLAGSHIP_TENANT_SLUG */
export const ZEDAI_TENANT_SLUG = FLAGSHIP_TENANT_SLUG;
