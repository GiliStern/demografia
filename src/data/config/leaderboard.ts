/**
 * Where the global leaderboard lives (a Supabase project, table `scores`;
 * see supabase/migrations). The key is the project's publishable key: it is
 * meant to ship in the browser, and the table's row-level security decides
 * what it may do (read scores, add a score).
 */
export const LEADERBOARD_CONFIG = {
  url: "https://fzkgyisrgkpapvrjmvbh.supabase.co",
  publishableKey: "sb_publishable_FV--0pGSccf6iuLFwpKtvw_Uk0sIy4x",
  table: "scores",
  /** Rows shown in the table. */
  pageSize: 10,
  maxNameLength: 16,
} as const;
