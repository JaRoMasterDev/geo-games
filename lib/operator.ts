// Who runs this copy of the site, for its legal notice and privacy notice.
// The source is public and anyone may host a copy, so none of this is written
// down here: it comes from the environment the site is built in. Without a
// name, an address and an email address the site has no legal pages, which
// is right for a copy on a developer's machine and wrong for a public one.

const NAME = (process.env.NEXT_PUBLIC_OPERATOR_NAME ?? "").trim();
const EMAIL = (process.env.NEXT_PUBLIC_OPERATOR_EMAIL ?? "").trim();

/** The postal address, one line each. In the variable the lines are parted by semicolons. */
const ADDRESS = (process.env.NEXT_PUBLIC_OPERATOR_ADDRESS ?? "")
  .split(";")
  .map((line) => line.trim())
  .filter(Boolean);

export const OPERATOR = {
  name: NAME,
  address: ADDRESS as readonly string[],
  email: EMAIL,
  /** Optional. */
  phone: (process.env.NEXT_PUBLIC_OPERATOR_PHONE ?? "").trim(),
};

/** Whether the site says who runs it, and so has its legal pages. */
export const HAS_OPERATOR = NAME !== "" && EMAIL !== "" && ADDRESS.length > 0;

/**
 * Where the database with the accounts is, in words that end a sentence
 * beginning "The database is in": "Frankfurt, Germany", say. It is the region
 * chosen for the Supabase project, which only whoever made it knows.
 */
export const DATABASE_PLACE = (process.env.NEXT_PUBLIC_DATABASE_PLACE ?? "").trim();

/**
 * Whether the site is built on Vercel. Then Vercel serves it, and its page
 * views are counted (app/layout.tsx). The privacy notice says so only then.
 */
export const ON_VERCEL = Boolean(process.env.VERCEL);

export const LEGAL_PATHS = {
  privacy: "/privacy",
  notice: "/legal-notice",
  terms: "/terms",
} as const;
