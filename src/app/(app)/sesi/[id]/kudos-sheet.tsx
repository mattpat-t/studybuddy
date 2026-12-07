"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { KudosSticker } from "@/components/stickers";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import type { SessionMember } from "@/lib/sessions";
import type { KudosSticker as KS } from "@/lib/types";

/** Bottom sheet: one kudos sticker per member (PRD F7, DESIGN.md §6 "Kudos"). */
export function KudosSheet({
  sessionId,
  members,
  stickers,
  alreadyGiven,
  onClose,
}: {
  sessionId: string;
  members: SessionMember[];
  stickers: KS[];
  alreadyGiven: string[];
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const toast = useToast();
  const pending = members.filter((m) => !alreadyGiven.includes(m.profile_id));
  const [pick, setPick] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit() {
    setBusy(true);
    const supabase = createClient();
    let ok = 0;
    for (const [untuk, stiker] of Object.entries(pick)) {
      const { error } = await supabase.rpc("give_kudos", { p_session: sessionId, p_untuk: untuk, p_stiker: stiker });
      if (!error) ok++;
    }
    setBusy(false);
    toast(ok ? `${ok} stiker kudos ditempel!` : "Kudos belum terkirim. Coba lagi ya.", ok ? "sukses" : "error");
    if (ok) onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-ink/40" role="dialog" aria-modal="true" aria-labelledby="kudos-title" onClick={onClose}>
      <motion.div
        initial={reduced ? { opacity: 0 } : { y: "100%" }}
        animate={reduced ? { opacity: 1 } : { y: 0 }}
        transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="mx-auto max-h-[85dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[24px] border-2 border-b-0 border-ink bg-paper p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center justify-between">
          <h2 id="kudos-title" className="text-2xl font-bold">Kasih stiker kudos</h2>
          <button type="button" aria-label="Tutup" onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-sunny-50">
            <X className="size-6" aria-hidden />
          </button>
        </div>
        <p className="font-hand text-xl text-muted-foreground">satu stiker buat tiap temen</p>

        {pending.length === 0 ? <p className="py-6 text-center">Kamu udah kasih kudos ke semua anggota. Makasih!</p> : null}

        <div className="mt-4 space-y-6">
          {pending.map((m) => (
            <section key={m.profile_id} aria-label={`Kudos untuk ${m.profiles?.nama_panggilan}`} className="space-y-3">
              <div className="flex items-center gap-2">
                <Avatar name={m.profiles?.nama_panggilan ?? "?"} seed={m.profiles?.avatar_key} url={m.profiles?.avatar_url} size={36} />
                <h3 className="text-lg font-semibold">{m.profiles?.nama_panggilan}</h3>
              </div>
              <div role="radiogroup" className="grid grid-cols-3 gap-3">
                {stickers.map((s) => {
                  const on = pick[m.profile_id] === s.key;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={s.label}
                      onClick={() => setPick((p) => ({ ...p, [m.profile_id]: s.key }))}
                      className={`rounded-[16px] border-2 p-2 transition-colors ${on ? "border-cobalt bg-cobalt-50" : "border-transparent hover:bg-sunny-50"}`}
                    >
                      <motion.div animate={on && !reduced ? { scale: [1.15, 1], rotate: [-6, 0] } : {}} transition={{ duration: 0.3 }}>
                        <KudosSticker stiker={s.key} label={s.label} size={56} id={`${m.profile_id}${s.key}`} />
                      </motion.div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {pending.length ? (
          <Button size="lg" className="mt-6 w-full" disabled={busy || Object.keys(pick).length === 0} onClick={submit}>
            {busy ? "Menempel…" : "Tempel kudos"}
          </Button>
        ) : null}
      </motion.div>
    </div>
  );
}
