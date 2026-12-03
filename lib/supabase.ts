import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseConfigured = Boolean(url && key);

// A placeholder keeps the build working before the .env file exists.
export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  key || "placeholder-key",
);
