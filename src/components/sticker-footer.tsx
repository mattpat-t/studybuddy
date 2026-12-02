import Link from "next/link";
import { BookOpenText, Heart, Sparkles } from "lucide-react";

/**
 * Sticker Footer with a script wordmark (DESIGN.md §3.1): cream frame, cobalt panel, die-cut stickers.
 * Built after the kedhareswer/sticker-slap-footer preview (Q20: not a 21st retrieval).
 */
const STICKERS = [
  { icon: BookOpenText, bg: "var(--sunny)", className: "top-4 right-6 rotate-12" },
  { icon: Heart, bg: "var(--bubblegum)", className: "-bottom-4 right-24 -rotate-6" },
  { icon: Sparkles, bg: "var(--mint)", className: "top-1/2 right-1/3 rotate-3 hidden sm:grid" },
];

export function StickerFooter() {
  return (
    <footer className="mt-16 mb-6 rounded-[28px] border-2 border-ink bg-paper p-2">
      <div className="relative overflow-hidden rounded-[22px] border-2 border-ink bg-cobalt px-6 pt-8 pb-10 text-white">
        <p className="font-hand text-6xl leading-none sm:text-7xl" aria-label="StudyBuddy">
          StudyBuddy
        </p>
        <p className="mt-3 max-w-sm text-white/90">Cari temen nugas yang matkulnya sama dan jamnya cocok. Dibuat buat anak Fasilkom UI.</p>
        <nav aria-label="Tautan footer" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-semibold">
          <Link href="/masuk" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            Masuk
          </Link>
          <a href="#cara-kerja" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            Cara kerja
          </a>
        </nav>
        {STICKERS.map(({ icon: Icon, bg, className }, i) => (
          <span key={i} aria-hidden className={`sticker absolute grid size-16 place-items-center rounded-full text-ink ${className}`} style={{ background: bg }}>
            <Icon className="size-7" strokeWidth={2.25} />
          </span>
        ))}
      </div>
      <p className="px-4 pt-3 pb-1 text-sm text-muted-foreground">Tugas kuliah 2026 · banyak stiker, nol rating bintang.</p>
    </footer>
  );
}
