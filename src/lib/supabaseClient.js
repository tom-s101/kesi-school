import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

if (!isSupabaseConfigured) {
  // Loud in dev, harmless in prod — App.jsx shows a friendly setup screen
  // instead of a blank crash when these are missing.
  console.warn(
    "[KESI Portal] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set. " +
    "Copy .env.example to .env and fill them in — see README.md."
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey)
  : null;
