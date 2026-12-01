import Link from "next/link";
import { CalendarDays, MapPin, Sticker, Video } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { CourseBadge } from "@/components/stickers";
import { jam, tanggalPendek } from "@/lib/time";
import { MODE_LABEL } from "@/lib/types";
import type { SessionRow } from "@/lib/sessions";

/** Ticket-style Sesi card (DESIGN.md §6 "Sesi"). */
export function SessionTicket({ s, meId, unread, kudosDue }: { s: SessionRow; meId: string; unread: boolean; kudosDue: boolean }) {
  const others = s.session_members.filter((m) => m.profile_id !== meId);
  const title = others.length === 1 ? `Bareng ${others[0].profiles?.nama_panggilan}` : `Sesi ${others.length + 1} orang`;
  return (
    <Link href={`/sesi/${s.id}`} className="sticker-card press relative flex overflow-hidden">
      <div className="flex-1 space-y-2 p-4">
        <div className="flex items-center gap-2">
          {s.courses ? <CourseBadge course={s.courses} tilt={false} className="text-xs" /> : null}
          {s.status === "batal" ? <span className="rounded-full bg-pink-50 px-2 text-xs font-bold">Batal</span> : null}
          {unread ? (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-destructive px-2 text-xs font-bold text-white">
              Pesan baru
            </span>
          ) : null}
        </div>
        <h3 className="text-xl font-bold">{title}</h3>
        <p className="text-sm font-semibold">{s.tasks?.judul ?? "Belajar umum / UAS"}</p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-4" aria-hidden /> {tanggalPendek(s.mulai)} · {jam(s.mulai)}–{jam(s.selesai)}
        </p>
        <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
          {s.mode === "online" ? <Video className="size-4" aria-hidden /> : <MapPin className="size-4" aria-hidden />}
          {MODE_LABEL[s.mode]}
          {s.lokasi ? ` · ${s.lokasi}` : ""}
        </p>
        {kudosDue ? (
          <p className="inline-flex items-center gap-1 rounded-full bg-sunny px-2.5 py-0.5 text-sm font-bold">
            <Sticker className="size-4" aria-hidden /> Kasih kudos
          </p>
        ) : null}
      </div>
      {/* ticket stub with the perforation */}
      <div className="relative flex w-20 flex-col items-center justify-center gap-1 border-l-2 border-dashed border-ink bg-cobalt-50 p-2">
        <span aria-hidden className="absolute -top-3 -left-3 size-6 rounded-full border-2 border-ink bg-paper" />
        <span aria-hidden className="absolute -bottom-3 -left-3 size-6 rounded-full border-2 border-ink bg-paper" />
        <div className="flex -space-x-3">
          {others.slice(0, 2).map((m) => (
            <Avatar key={m.profile_id} name={m.profiles?.nama_panggilan ?? "?"} seed={m.profiles?.avatar_key} url={m.profiles?.avatar_url} size={34} />
          ))}
        </div>
        <span className="text-xs font-bold">{s.session_members.length} orang</span>
      </div>
    </Link>
  );
}
