"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Avatar } from "@/components/avatar";
import { Confetti } from "@/components/confetti";
import { Button } from "@/components/ui/button";

/** "Kamu match!" modal: confetti + two avatars stuck together (DESIGN.md §6). */
export function MatchModal({
  me,
  them,
  sessionId,
  grup,
  onClose,
}: {
  me: { name: string; seed?: string | null; url?: string | null };
  them: { name: string; seed?: string | null; url?: string | null };
  sessionId: string;
  grup: boolean;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pop = reduced ? { initial: { opacity: 0 }, animate: { opacity: 1 } } : { initial: { opacity: 0, scale: 0.8, y: 30 }, animate: { opacity: 1, scale: 1, y: 0 } };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 px-4" role="dialog" aria-modal="true" aria-labelledby="match-title">
      <Confetti />
      <motion.div
        ref={ref}
        {...pop}
        transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1], delay: reduced ? 0 : 0.15 }}
        className="sticker-card relative w-full max-w-[400px] space-y-5 bg-paper p-6 text-center"
      >
        {reduced ? <span className="sticker inline-block rotate-[-4deg] rounded-[10px] bg-sunny px-3 py-1 font-heading text-lg font-bold">Match!</span> : null}
        <div className="flex items-center justify-center">
          <motion.div initial={reduced ? false : { x: -40, rotate: -20 }} animate={{ x: 8, rotate: -6 }} transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.2 }}>
            <Avatar name={me.name} seed={me.seed} url={me.url} size={96} />
          </motion.div>
          <motion.div initial={reduced ? false : { x: 40, rotate: 20 }} animate={{ x: -8, rotate: 6 }} transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.2 }}>
            <Avatar name={them.name} seed={them.seed} url={them.url} size={96} />
          </motion.div>
        </div>
        <div>
          <h2 id="match-title" className="text-4xl font-bold">
            {grup ? "Kamu gabung Sesi!" : "Kamu match!"}
          </h2>
          <p className="mt-1 text-muted-foreground">
            {grup ? `Sapa anggota Sesi ${them.name} di chat.` : `Kamu dan ${them.name} sama-sama mau nugas bareng.`}
          </p>
        </div>
        <div className="grid gap-3">
          <Button asChild size="lg">
            <Link href={`/sesi/${sessionId}`} onClick={onClose}>
              Chat sekarang
            </Link>
          </Button>
          <Button variant="outline" onClick={onClose}>
            Lanjut swipe
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
