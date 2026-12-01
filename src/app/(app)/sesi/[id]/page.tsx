import { notFound } from "next/navigation";
import { getMe } from "@/lib/me";
import { getReference } from "@/lib/reference";
import { SESSION_SELECT, type SessionRow } from "@/lib/sessions";
import { ChatRoom, type Message } from "./chat-room";

export default async function SesiDetailPage({ params }: PageProps<"/sesi/[id]">) {
  const { id } = await params;
  const { supabase, user, profile } = await getMe();
  const { stickers } = await getReference();

  const [{ data: session }, { data: messages }, { data: given }] = await Promise.all([
    supabase.from("sessions").select(SESSION_SELECT).eq("id", id).maybeSingle(),
    supabase.from("messages").select("id,sender_id,isi,jenis,created_at").eq("session_id", id).order("created_at").limit(200),
    supabase.from("kudos").select("untuk_id").eq("session_id", id).eq("dari_id", user.id),
  ]);
  if (!session) notFound();

  await supabase.from("session_reads").upsert({ session_id: id, profile_id: user.id, last_read_at: new Date().toISOString() });

  return (
    <ChatRoom
      session={session as unknown as SessionRow}
      initialMessages={(messages ?? []) as Message[]}
      me={{ id: user.id, isDemo: profile.is_demo }}
      stickers={stickers}
      kudosGivenTo={(given ?? []).map((k) => k.untuk_id)}
    />
  );
}

// Per-user data on every request (Next 16 Cache Components).
export const instant = false;
