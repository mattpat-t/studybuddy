"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/**
 * Confetti burst for "Kamu match!" (DESIGN.md §4.8): palette accents, under 1.5s.
 * Built with Motion following the motiondotdev/motion-confetti pattern (Q20: no 21st retrieval spent on it).
 * With reduced motion it renders nothing; the modal shows a static "Match!" badge instead.
 */
const COLORS = ["var(--cobalt)", "var(--sunny)", "var(--bubblegum)", "var(--mint)", "var(--tangerine)"];

export function Confetti({ pieces = 36 }: { pieces?: number }) {
  const reduced = useReducedMotion();
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => {
        const angle = (i / pieces) * Math.PI * 2 + ((i * 7) % 5) * 0.08;
        const dist = 140 + ((i * 37) % 90);
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 40,
          r: ((i * 53) % 360) - 180,
          color: COLORS[i % COLORS.length],
          w: 8 + (i % 3) * 3,
          h: i % 2 ? 8 : 14,
          round: i % 4 === 0,
        };
      }),
    [pieces],
  );
  if (reduced) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute top-1/3 left-1/2 z-10">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute border border-ink"
          style={{ width: b.w, height: b.h, background: b.color, borderRadius: b.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 160], opacity: [1, 1, 0], rotate: b.r, scale: 1 }}
          transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1], times: [0, 0.45, 1] }}
        />
      ))}
    </div>
  );
}
