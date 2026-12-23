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
