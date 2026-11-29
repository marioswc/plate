import { supabase } from "@/lib/supabase";

export type LogoutResult = { ok: true } | { ok: false; error: string };

export async function logoutService(): Promise<LogoutResult> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
