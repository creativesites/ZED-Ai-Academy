/**
 * The privacy policy, terms and account deletion pages.
 *
 * DRAFTS. Nobody qualified in law has checked them. Until `effective` has a date they
 * don't exist on the live site (previews and local builds show them, marked as drafts),
 * and the footer doesn't link to them.
 *
 * Before giving it a date, check: the legal name of whoever runs CS Learn; registration
 * with Zambia's Data Protection Commissioner, and what the Data Protection Act requires for
 * keeping data outside Zambia; the age limit; and that the 30 days for deletion can be kept.
 */
export const LEGAL = {
  /** Who is responsible. Use the registered name if there is one. */
  operator: "CreativeSites",
  place: "Lusaka, Zambia",
  minimumAge: 18,
  deletionDays: 30,
  /** For example "1 February 2027". Empty while these are drafts. */
  effective: "" as string,
};

export const legalPublished = () => LEGAL.effective !== "";
/** Drafts can be read anywhere but on the live site. */
export const legalVisible = () => legalPublished() || process.env.VERCEL_ENV !== "production";
