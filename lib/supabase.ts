import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** 環境変数が揃っているときだけSupabaseに接続する。未設定ならサンプルデータで動く。 */
export const supabase: SupabaseClient | null =
  url && anonKey && !url.includes("your-project")
    ? createClient(url, anonKey)
    : null;

export const isSupabaseConfigured = supabase !== null;
