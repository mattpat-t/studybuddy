import Link from "next/link";
import { getMe } from "@/lib/me";
import { PageHeader } from "@/components/page-header";
import { SessionTicket } from "@/components/session-ticket";
import { SESSION_SELECT, kudosWindowOpen, nowMs, sessionPhase, type SessionRow } from "@/lib/sessions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function SesiPage({ searchParams }: PageProps<"/sesi">) {
  const { supabase, user } = await getMe();
  const { tab = "akan" } = await searchParams;
  const now = nowMs();

  const { data: mine } = await supabase.from("session_members").select("session_id").eq("profile_id", user.id);
  const ids = (mine ?? []).map((m) => m.session_id);
  const [{ data: sessions }, { data: reads }, { data: latest }, { data: given }] = ids.length
    ? await Promise.all([
        supabase.from("sessions").select(SESSION_SELECT).in("id", ids).order("mulai", { ascending: tab === "akan" }),
        supabase.from("session_reads").select("session_id,last_read_at").in("session_id", ids),
        supabase.from("messages").select("session_id,created_at,sender_id").in("session_id", ids).order("created_at", { ascending: false }).limit(300),
        supabase.from("kudos").select("session_id").eq("dari_id", user.id).in("session_id", ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const readAt = new Map((reads ?? []).map((r) => [r.session_id, new Date(r.last_read_at).getTime()]));
  const unread = new Set(
    (latest ?? []).filter((m) => m.sender_id !== user.id && new Date(m.created_at).getTime() > (readAt.get(m.session_id) ?? 0)).map((m) => m.session_id),
  );
  const gaveIn = new Set((given ?? []).map((k) => k.session_id));

  const all = (sessions ?? []) as unknown as SessionRow[];
  const upcoming = all.filter((s) => sessionPhase(s, now) === "akan");
  const done = all.filter((s) => sessionPhase(s, now) !== "akan");
  const list = tab === "selesai" ? done : upcoming;

  return (
    <main>
      <PageHeader title="Sesi" note="janjian nugas kamu" />
      <div role="tablist" aria-label="Jenis Sesi" className="mx-4 grid grid-cols-2 rounded-[16px] border-2 border-ink bg-white p-1">
        {[
          { key: "akan", label: `Akan datang (${upcoming.length})` },
          { key: "selesai", label: `Selesai (${done.length})` },
        ].map((t) => (
          <Link
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            href={`/sesi?tab=${t.key}`}
            className={cn("grid min-h-11 place-items-center rounded-[12px] font-bold", tab === t.key ? "bg-cobalt text-white" : "hover:bg-sunny-50")}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <ul className="space-y-4 px-4 pt-5">
        {list.map((s) => (
          <li key={s.id}>
            <SessionTicket
              s={s}
              meId={user.id}
              unread={unread.has(s.id)}
              kudosDue={kudosWindowOpen(s, now) && !gaveIn.has(s.id)}
            />
          </li>
        ))}
      </ul>

      {list.length === 0 ? (
        <div className="mx-4 mt-6 space-y-3 rounded-[24px] border-2 border-dashed border-ink/40 p-6 text-center">
          <p className="font-hand text-2xl">{tab === "selesai" ? "Belum ada Sesi yang selesai" : "Belum ada janjian nugas"}</p>
          {tab !== "selesai" ? (
            <Button asChild>
              <Link href="/cari">Cari temen nugas</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}

// Per-user data on every request (Next 16 Cache Components).
export const instant = false;
