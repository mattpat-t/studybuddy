"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Heart } from "lucide-react";
import { Avatar } from "@/components/avatar";

/**
 * Card Fan for the landing hero (DESIGN.md §3.1: fanned cards, a handwritten note with a self-drawing arrow,
 * heart burst). Built with Motion after the aashirzayd/card-fan preview, because the day's 21st.dev
 * retrievals were used up (Q20).
 */
export type FanCard = { name: string; seed: string; matkul: string; tugas: string; jam: string; bg: string };

const SPREAD = [-14, -5, 5, 14];
const OFFSET = [-96, -32, 32, 96];
// Half the width a 190px card takes up when tilted 14° (190·cos14° + 260·sin14° ≈ 247), plus a little air.
const TILTED_HALF_W = 128;

/** Cards shrink a little on phones (~0.86 at 375px) so the fan can still open up. */
function cardScaleFor(width: number) {
  if (!width) return 1;
  return Math.min(1, Math.max(0.8, width / 400));
}

/** How far to fan out (0.35–1) so the tilted outer cards stay inside the container. */
function spreadFor(width: number, cardScale: number) {
  if (!width) return 1;
  return Math.min(1, Math.max(0.35, (width / 2 - TILTED_HALF_W * cardScale) / OFFSET[3]));
}

function HeartBurst({ id }: { id: number }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <motion.span
            key={`${id}-${i}`}
            className="absolute text-bubblegum"
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: Math.cos(a) * 70, y: Math.sin(a) * 70 - 20, scale: 1, opacity: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <Heart className="size-5 fill-bubblegum stroke-ink" strokeWidth={1.5} />
          </motion.span>
        );
      })}
    </span>
  );
}

export function CardFan({ cards, note }: { cards: FanCard[]; note: string }) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const [burst, setBurst] = useState<{ card: number; id: number } | null>(null);
  const [width, setWidth] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const shown = cards.slice(0, 4);
  const cardScale = cardScaleFor(width);
  const spread = spreadFor(width, cardScale);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    // overflow-x-clip: the spring entrance overshoots for a few frames; clip sideways only so the page never scrolls
    <div ref={boxRef} className="relative mx-auto h-[360px] w-full max-w-[460px] overflow-x-clip md:overflow-x-visible">
      <ul aria-label="Contoh kartu temen nugas" className="absolute inset-x-0 top-4 h-[280px]">
        {shown.map((c, i) => {
          const lifted = active === i;
          return (
            <motion.li
              key={c.name}
              className="absolute top-0 left-1/2 -ml-[95px] w-[190px] origin-bottom"
              style={{ zIndex: lifted ? 10 : i }}
              initial={reduced ? false : { x: 0, rotate: 0, y: 30, opacity: 0 }}
              animate={{
                x: (OFFSET[i] ?? 0) * spread,
                rotate: lifted ? 0 : (SPREAD[i] ?? 0) * Math.max(0.6, spread),
                y: lifted ? -18 : Math.abs(SPREAD[i] ?? 0) * 1.4,
                opacity: 1,
                scale: (lifted ? 1.06 : 1) * cardScale,
              }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 22, delay: active === null ? 0.1 + i * 0.07 : 0 }}
              onHoverStart={() => setActive(i)}
              onHoverEnd={() => setActive(null)}
            >
              <button
                type="button"
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={() => setBurst({ card: i, id: Date.now() })}
                aria-label={`${c.name}, ${c.matkul} ${c.tugas}, ${c.jam}. Kasih hati`}
                className="sticker-card relative block w-full space-y-2 p-4 text-left"
                style={{ background: c.bg }}
              >
                <Avatar name={c.name} seed={c.seed} size={56} />
                <span className="block font-heading text-xl font-bold">{c.name}</span>
                <span className="block text-sm font-bold">{c.matkul}</span>
                <span className="block text-sm">{c.tugas}</span>
                <span className="block font-hand text-lg leading-none">{c.jam}</span>
                <AnimatePresence>{burst?.card === i && !reduced ? <HeartBurst id={burst.id} /> : null}</AnimatePresence>
              </button>
            </motion.li>
          );
        })}
      </ul>

      <div aria-hidden className="absolute right-0 bottom-0 flex items-end gap-1 text-cobalt">
        <svg viewBox="0 0 90 60" className="h-14 w-24 -scale-x-100" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <motion.path
            d="M4 56C20 30 46 14 84 8"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, delay: 0.7, ease: "easeInOut" }}
          />
          <motion.path d="M70 4l14 4-8 12" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 1.5 }} />
        </svg>
        <motion.p
          className="mb-1 -rotate-3 font-hand text-2xl leading-tight"
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
        >
          {note}
        </motion.p>
      </div>
    </div>
  );
}
