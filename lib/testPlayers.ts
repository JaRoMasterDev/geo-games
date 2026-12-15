// The players of supabase/seed.sql who can sign in, with the password that
// file gives them. They exist on a local stack only (`npx supabase start`):
// the hosted site has no email sign-in, so these open nothing there.

export const TEST_PLAYERS: readonly { label: string; email: string }[] = [
  { label: "anna", email: "anna@example.test" },
  { label: "ben", email: "ben@example.test" },
  { label: "a player without a username", email: "new@example.test" },
];

export const TEST_PASSWORD = "geo-games-local";
