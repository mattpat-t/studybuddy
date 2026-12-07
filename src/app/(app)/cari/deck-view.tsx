"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Clock, Users } from "lucide-react";
import { SwipeDeck, type SwipeChoice } from "@/components/ui/swipe-deck";
import { ChoiceChips } from "@/components/choice-chips";
import { DeckCardView } from "@/components/deck-card";
import { MatchModal } from "@/components/match-modal";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { COURSE_COLOR } from "@/lib/sticker";
import type { Course, DeckCard, StyleTag, SwipeResult, Task } from "@/lib/types";

type Person = { name: string; seed?: string | null; url?: string | null };
type Match = { sessionId: string; them: Person; grup: boolean };

const keyOf = (c: DeckCard) => `${c.kind}:${c.target_plan_id ?? c.target_session_id}:${c.my_plan_id}`;

function EmptyState({ hasActivePlan }: { hasActivePlan: boolean }) {
  return (
    <div className="sticker-card flex h-full flex-col items-center justify-center gap-4 bg-white p-6 text-center">
      <svg viewBox="0 0 80 80" className="size-20" aria-hidden="true">
        <circle cx="40" cy="40" r="34" fill="var(--sunny)" stroke="var(--ink)" strokeWidth="3" />
        <circle cx="29" cy="35" r="3.5" fill="var(--ink)" />
        <circle cx="51" cy="35" r="3.5" fill="var(--ink)" />
        <path d="M28 55c6-6 18-6 24 0" stroke="var(--ink)" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
      <div>
        <h2 className="text-2xl font-bold">{hasActivePlan ? "Belum ada yang cocok" : "Belum ada Rencana aktif"}</h2>
        <p className="text-muted-foreground">
          {hasActivePlan ? "Coba geser jamnya, ganti mode, atau bikin Sesi terbuka sendiri." : "Bikin Rencana dulu, nanti kartu temen nugas muncul di sini."}
        </p>
      </div>
      <div className="grid w-full gap-2">
        <Button asChild>
          <Link href="/rencana/baru">
            <CalendarPlus aria-hidden /> {hasActivePlan ? "Bikin Rencana di jam lain" : "Bikin Rencana"}
          </Link>
        </Button>
        {hasActivePlan ? (
          <Button asChild variant="outline">
            <Link href="/sesi">
              <Users aria-hidden /> Buka Sesi buat grup
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function DeckView({
  initial,
  courses,
  tasks,
  tags,
  hasActivePlan,
  isDemo,
  me,
}: {
  initial: DeckCard[];
  courses: Course[];
  tasks: Task[];
  tags: StyleTag[];
  hasActivePlan: boolean;
  isDemo: boolean;
  me: Person;
}) {
  const toast = useToast();
  const [filter, setFilter] = useState<string>("semua");
  const [match, setMatch] = useState<Match | null>(null);
  const [locked, setLocked] = useState(false);
  const [deckKey, setDeckKey] = useState(0);
  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const singkatanById = useMemo(() => new Map(tasks.map((t) => [t.id, t.singkatan])), [tasks]);
  const presentCourses = useMemo(() => courses.filter((c) => initial.some((x) => x.course_id === c.id)), [courses, initial]);
  const items = useMemo(() => (filter === "semua" ? initial : initial.filter((c) => c.course_id === filter)), [initial, filter]);

  const onDecide = useCallback(
    async (card: DeckCard, choice: SwipeChoice) => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("swipe", {
        p_my_plan: card.my_plan_id,
        p_arah: choice === "right" ? "kanan" : "kiri",
        p_target_plan: card.target_plan_id,
        p_target_session: card.target_session_id,
      });
      if (error) {
        toast("Swipe-nya gagal kekirim. Cek koneksi ya.", "error");
        return;
      }
      const r = data as SwipeResult;
      const them = { name: card.nama_panggilan, seed: card.avatar_key, url: card.avatar_url };
      setLocked(r.result === "match" || r.result === "gabung");
      if (r.result === "match" || r.result === "gabung") {
        setMatch({ sessionId: r.session_id!, them, grup: r.result === "gabung" });
        if (isDemo) setTimeout(() => void supabase.rpc("demo_seed_reply", { p_session: r.session_id }).then(), 2500); // query builders are lazy: .then() sends it
      } else if (r.result === "ajakan") {
        toast(`Ajakan terkirim. Tunggu ${card.nama_panggilan} swipe balik ya`);
      } else if (r.result === "penuh") {
        toast("Sesi penuh, cari yang lain yuk", "error");
      } else if (r.result === "tutup") {
        toast("Sesi ini udah nggak nerima anggota baru", "error");
      }
    },
    [toast, isDemo],
  );

  const onUndo = useCallback(async () => {
    const { data } = await createClient().rpc("undo_swipe", {});
    if (data?.result === "terkunci") toast("Yang udah match nggak bisa dibatalin. Keluar dari Sesi aja kalau berubah pikiran.");
  }, [toast]);

  return (
    <section className="px-1">
      {presentCourses.length > 1 ? (
        <div className="-mt-1 overflow-x-auto px-3 pb-3">
          <ChoiceChips
            label="Filter matkul"
            className="w-max flex-nowrap"
            options={[{ value: "semua", label: "Semua" }, ...presentCourses.map((c) => ({ value: c.id, label: c.singkatan, color: COURSE_COLOR[c.warna_stiker] }))]}
            value={[filter]}
            onChange={([v]) => {
              setFilter(v);
              setDeckKey((k) => k + 1);
            }}
          />
        </div>
      ) : null}

      <SwipeDeck
        key={deckKey}
        items={items}
        itemKey={keyOf}
        itemLabel={(c) => `${c.kind === "grup" ? "Sesi grup" : ""} ${c.nama_panggilan}, ${c.task_judul ?? "Belajar umum"}`}
        onDecide={(c, choice) => {
          setLocked(false);
          void onDecide(c, choice);
        }}
        onUndo={() => void onUndo()}
        undoLocked={locked}
        height={460}
        empty={<EmptyState hasActivePlan={hasActivePlan} />}
      >
        {(card) => <DeckCardView card={card} course={courseById.get(card.course_id)} tags={tags} taskSingkatan={card.task_id ? singkatanById.get(card.task_id) : null} />}
      </SwipeDeck>

      {items.length === 0 ? null : (
        <p className="mt-3 flex items-center justify-center gap-1 text-sm text-muted-foreground">
          <Clock className="size-4" aria-hidden /> Kartu diurutkan dari tugas yang sama dan waktu bareng paling lama
        </p>
      )}

      {match ? <MatchModal me={me} them={match.them} sessionId={match.sessionId} grup={match.grup} onClose={() => setMatch(null)} /> : null}
    </section>
  );
}
