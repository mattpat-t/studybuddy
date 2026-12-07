"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { ArrowLeft } from "lucide-react";
import { ChoiceChips } from "@/components/choice-chips";
import { RencanaForm } from "@/components/rencana-form";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { createClient } from "@/lib/supabase/client";
import { COURSE_COLOR } from "@/lib/sticker";
import { ANGKATAN, saveCoursesAndTags } from "@/lib/profile";
import type { Course, StyleTag, Task } from "@/lib/types";

/** Onboarding in 3 steps, under a minute (PRD F2). */
export function Onboarding({ courses, tasks, tags }: { courses: Course[]; tasks: Task[]; tags: StyleTag[] }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [myCourses, setMyCourses] = useState<string[]>([]);
  const [myTags, setMyTags] = useState<string[]>([]);
  const [angkatan, setAngkatan] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveProfile() {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const id = data.user!.id;
    const [listError, { error: profileError }] = await Promise.all([
      saveCoursesAndTags(supabase, id, myCourses, myTags),
      supabase.from("profiles").update({ angkatan }).eq("id", id),
    ]);
    if (listError || profileError) {
      setError("Pilihanmu belum tersimpan. Coba lagi ya.");
      return false;
    }
    setError(null);
    return true;
  }

  async function finish() {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", data.user!.id);
    router.push("/cari");
    router.refresh();
  }

  const steps = [
    {
      title: "Matkul apa aja yang kamu ambil?",
      body: (
        <div className="space-y-6">
          <ChoiceChips
            label="Matkul yang diambil"
            multiple
            options={courses.map((c) => ({ value: c.id, label: c.nama, color: COURSE_COLOR[c.warna_stiker] }))}
            value={myCourses}
            onChange={setMyCourses}
          />
          <section className="space-y-2">
            <h2 className="text-xl font-semibold">Angkatan berapa?</h2>
            <ChoiceChips
              label="Angkatan"
              options={ANGKATAN.map((a) => ({ value: String(a), label: String(a) }))}
              value={angkatan ? [String(angkatan)] : []}
              onChange={([a]) => setAngkatan(Number(a))}
            />
          </section>
        </div>
      ),
      canNext: myCourses.length > 0 && angkatan !== null,
    },
    {
      title: "Gaya belajarmu kayak gimana?",
      note: "pilih 1–3 stiker",
      body: (
        <ChoiceChips label="Stiker gaya belajar" multiple max={3} options={tags.map((t) => ({ value: t.key, label: t.label }))} value={myTags} onChange={setMyTags} />
      ),
      canNext: myTags.length >= 1,
    },
    {
      title: "Kapan mau nugas?",
      note: "bikin Rencana pertamamu",
      body: <RencanaForm courses={courses.filter((c) => myCourses.includes(c.id))} tasks={tasks} submitLabel="Selesai, cari temen!" onSaved={finish} />,
      canNext: false,
    },
  ];
  const s = steps[step];

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[480px] px-4 py-5">
      <div className="flex items-center justify-between">
        {step > 0 ? (
          <button type="button" onClick={() => setStep(step - 1)} className="inline-flex min-h-11 items-center gap-1 font-semibold">
            <ArrowLeft className="size-5" aria-hidden /> Kembali
          </button>
        ) : (
          <Logo size="sm" />
        )}
        <ol aria-label={`Langkah ${step + 1} dari 3`} className="flex gap-2">
          {steps.map((_, i) => (
            <li key={i} aria-current={i === step ? "step" : undefined} className={`size-3.5 rounded-full border-2 border-ink ${i <= step ? "bg-sunny" : "bg-white"}`} />
          ))}
        </ol>
      </div>

      <AnimatePresence mode="wait">
        <motion.section
          key={step}
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: -24 }}
          transition={{ duration: 0.25 }}
          className="mt-6 space-y-5"
        >
          <div>
            <h1 className="text-3xl font-bold">{s.title}</h1>
            {s.note ? <p className="font-hand text-xl text-muted-foreground">{s.note}</p> : null}
          </div>
          {s.body}
          {error ? (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {error}
            </p>
          ) : null}
          {step < 2 ? (
            <Button
              size="lg"
              className="w-full"
              disabled={!s.canNext}
              onClick={async () => {
                if (step === 1 && !(await saveProfile())) return;
                setStep(step + 1);
              }}
            >
              Lanjut
            </Button>
          ) : null}
        </motion.section>
      </AnimatePresence>
    </main>
  );
}
