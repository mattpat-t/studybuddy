import {
  BookOpenText,
  Clock3,
  Coffee,
  Cookie,
  Flame,
  Headphones,
  Lightbulb,
  MessagesSquare,
  Moon,
  NotebookPen,
  PartyPopper,
  Sun,
  Target,
  Timer,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import { COURSE_COLOR, tiltFor } from "@/lib/sticker";
import { cn } from "@/lib/utils";
import type { Course } from "@/lib/types";

/** Course badge: die-cut sticker in the course's colour (DESIGN.md §4.4). */
export function CourseBadge({ course, className, tilt = true }: { course: Pick<Course, "id" | "singkatan" | "warna_stiker">; className?: string; tilt?: boolean }) {
  const c = COURSE_COLOR[course.warna_stiker] ?? COURSE_COLOR.sunny;
  return (
    <span
      className={cn("sticker inline-flex items-center rounded-full px-3 py-1 font-heading text-sm font-semibold", className)}
      style={{ background: c.bg, color: c.fg, rotate: tilt ? `${tiltFor(course.id)}deg` : undefined }}
    >
      {course.singkatan}
    </span>
  );
}

type StickerArt = { icon: LucideIcon; bg: string };

const STYLE_ART: Record<string, StickerArt> = {
  pomodoro: { icon: Timer, bg: "var(--bubblegum)" },
  suka_diskusi: { icon: MessagesSquare, bg: "var(--cobalt-50)" },
  fokus_diem: { icon: VolumeX, bg: "var(--mint-50)" },
  night_owl: { icon: Moon, bg: "var(--cobalt-50)" },
  morning_person: { icon: Sun, bg: "var(--sunny)" },
  suka_ngopi: { icon: Coffee, bg: "var(--sunny-50)" },
  bikin_catatan: { icon: NotebookPen, bg: "var(--pink-50)" },
  musik_lofi: { icon: Headphones, bg: "var(--mint)" },
};

const KUDOS_ART: Record<string, StickerArt> = {
  penjelas_handal: { icon: Lightbulb, bg: "var(--sunny)" },
  tepat_waktu: { icon: Clock3, bg: "var(--mint)" },
  bawa_snack: { icon: Cookie, bg: "var(--tangerine)" },
  penyemangat: { icon: Flame, bg: "var(--bubblegum)" },
  fokus_maksimal: { icon: Target, bg: "var(--cobalt-50)" },
  teman_seru: { icon: PartyPopper, bg: "var(--pink-50)" },
};

/** Small learning-style chip with an illustrated icon (never emoji as icon, DESIGN.md §4.9). */
export function StyleChip({ tag, label }: { tag: string; label: string }) {
  const art = STYLE_ART[tag] ?? { icon: BookOpenText, bg: "var(--sunny-50)" };
  const Icon = art.icon;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white py-0.5 pr-2.5 pl-0.5 text-sm font-semibold">
      <span className="grid size-6 place-items-center rounded-full border-2 border-ink" style={{ background: art.bg }}>
        <Icon className="size-3.5" strokeWidth={2.5} aria-hidden />
      </span>
      {label}
    </span>
  );
}

/** Kudos sticker: a round die-cut illustration with its name underneath. */
export function KudosSticker({ stiker, label, size = 72, id }: { stiker: string; label: string; size?: number; id?: string }) {
  const art = KUDOS_ART[stiker] ?? { icon: PartyPopper, bg: "var(--sunny)" };
  const Icon = art.icon;
  return (
    <figure className="flex flex-col items-center gap-2 text-center" style={{ rotate: `${tiltFor(id ?? stiker)}deg` }}>
      <span className="sticker grid place-items-center rounded-full" style={{ width: size, height: size, background: art.bg }}>
        <Icon style={{ width: size * 0.45, height: size * 0.45 }} strokeWidth={2.25} aria-hidden />
      </span>
      <figcaption className="text-xs leading-tight font-semibold">{label}</figcaption>
    </figure>
  );
}

/** Hand-drawn style arrow for "alasan cocok" annotations (decorative). */
export function ScribbleArrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 20" aria-hidden="true" className={cn("h-4 w-8", className)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M38 12c-8-6-20-8-34-2" />
      <path d="M9 4 3 10l7 4" />
    </svg>
  );
}

/** Yellow tape strip for group cards (DESIGN.md §5.3). */
export function Tape({ className }: { className?: string }) {
  return <span aria-hidden className={cn("absolute h-6 w-20 rotate-[-8deg] bg-sunny/80 shadow-sm", className)} />;
}
