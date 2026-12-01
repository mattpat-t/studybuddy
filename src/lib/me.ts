import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Current user + profile for server components. Redirects signed-out visitors to /masuk. */
export const getMe = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/masuk");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
  if (!profile) redirect("/masuk");
  return { supabase, user: data.user, profile };
});

/** Number of Sesi with chat messages newer than my last visit (for the Sesi tab badge). */
export async function unreadSessions(): Promise<number> {
  const { supabase, user } = await getMe();
  const { data: mine } = await supabase.from("session_members").select("session_id").eq("profile_id", user.id);
  const ids = (mine ?? []).map((m) => m.session_id);
  if (!ids.length) return 0;
  const [{ data: reads }, { data: latest }] = await Promise.all([
    supabase.from("session_reads").select("session_id,last_read_at").in("session_id", ids),
    supabase.from("messages").select("session_id,created_at,sender_id").in("session_id", ids).order("created_at", { ascending: false }).limit(200),
  ]);
  const readAt = new Map((reads ?? []).map((r) => [r.session_id, new Date(r.last_read_at).getTime()]));
  const unread = new Set<string>();
  for (const m of latest ?? []) {
    if (m.sender_id === user.id) continue;
    if (new Date(m.created_at).getTime() > (readAt.get(m.session_id) ?? 0)) unread.add(m.session_id);
  }
  return unread.size;
}
