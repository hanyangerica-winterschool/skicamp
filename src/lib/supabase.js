import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY
)?.trim();

function validConfig() {
  if (
    !url ||
    !key ||
    url.includes("your-project") ||
    key.includes("your-publishable-key")
  )
    return false;
  try {
    return (
      ["https:", "http:"].includes(new URL(url).protocol) &&
      !key.startsWith("sb_secret_")
    );
  } catch {
    return false;
  }
}

export const supabase = validConfig()
  ? createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

// Admin credentials and sessions are kept in memory, separate from the survey.
// Refreshing/closing the page discards the session; never store passwords or keys.
export function createAdminClient() {
  return validConfig()
    ? createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storageKey: "hews-admin-memory-session",
        },
      })
    : null;
}
