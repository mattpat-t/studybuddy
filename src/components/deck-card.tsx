import { CalendarDays, Clock, MapPin, Users, Video } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { CourseBadge, ScribbleArrow, StyleChip, Tape } from "@/components/stickers";
import { durasiBareng, jam, tanggalPendek } from "@/lib/time";
import { MODE_LABEL, type Course, type DeckCard as Card, type StyleTag } from "@/lib/types";

/** "Alasan cocok", written in Caveat with a scribbled arrow (DESIGN.md §5.2). */
export function alasanCocok(card: Card, taskSingkatan?: string | null) {
  if (card.alasan) return card.alasan; // sudah dihitung mesin pencocokan Python
  const parts = [];
  if (card.tugas_sama && card.task_judul) parts.push(`sama-sama ${taskSingkatan || card.task_judul}`);
  else if (card.tugas_sama) parts.push("sama-sama belajar umum");
  parts.push(durasiBareng(card.irisan_menit));
  if (card.gaya_sama > 0) parts.push("gaya belajar mirip");
  return parts.join(" · ");
}

/** A deck card: big sticker for a person's Rencana or an open group Sesi (DESIGN.md §5.1, §5.3). */
export function DeckCardView({ card, course, tags, taskSingkatan }: { card: Card; course?: Course; tags: StyleTag[]; taskSingkatan?: string | null }) {
  const grup = card.kind === "grup";
  const tagLabel = new Map(tags.map((t) => [t.key, t.label]));
  return (
    <article className="relative flex h-full flex-col gap-3 p-5">
      {grup ? <Tape className="-top-1 right-6" /> : null}
      <div className="flex items-start justify-between gap-3">
        {course ? <CourseBadge course={course} /> : <span />}
        {card.tugas_sama && card.task_judul ? (
          <span className="sticker rotate-3 rounded-[10px] bg-sunny px-2.5 py-1 font-heading text-sm font-bold">Tugas sama!</span>
        ) : null}
      </div>

      <div className="flex items-center gap-4">
        <Avatar seed={card.avatar_key} url={card.avatar_url} name={card.nama_panggilan} size={76} />
        <div className="min-w-0">
          <h2 className="truncate text-2xl font-bold">
            {grup ? `Sesi ${card.nama_panggilan}` : card.nama_panggilan}
          </h2>
          <p className="text-sm text-muted-foreground">
            {grup ? (
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Users className="size-4" aria-hidden /> {card.jumlah_anggota}/5 orang
              </span>
            ) : card.angkatan ? (
              `Angkatan ${card.angkatan}`
            ) : null}
          </p>
        </div>
      </div>

      <p className="flex items-center gap-1 font-hand text-2xl leading-tight text-cobalt">
        <ScribbleArrow className="shrink-0" />
        {alasanCocok(card, taskSingkatan)}
      </p>

      <dl className="grid gap-1.5 text-[15px]">
        <div className="flex items-center gap-2">
          <dt className="sr-only">Tugas</dt>
          <span aria-hidden className="w-5" />
          <dd className="font-semibold">{card.task_judul ?? "Belajar umum"}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Waktu</dt>
          <CalendarDays className="size-5 shrink-0" aria-hidden />
          <dd>
            {tanggalPendek(card.mulai)} · <Clock className="inline size-4 align-[-2px]" aria-hidden /> {jam(card.mulai)}–{jam(card.selesai)}
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Mode</dt>
          {card.mode === "online" ? <Video className="size-5 shrink-0" aria-hidden /> : <MapPin className="size-5 shrink-0" aria-hidden />}
          <dd className="truncate">
            {MODE_LABEL[card.mode]}
            {card.catatan_lokasi ? ` · ${card.catatan_lokasi}` : ""}
          </dd>
        </div>
      </dl>

      {card.bio && !grup ? <p className="line-clamp-2 text-[15px] text-muted-foreground">“{card.bio}”</p> : null}

      <div className="mt-auto flex flex-wrap gap-1.5">
        {card.tags.slice(0, 3).map((t) => (
          <StyleChip key={t} tag={t} label={tagLabel.get(t) ?? t} />
        ))}
      </div>
    </article>
  );
}
