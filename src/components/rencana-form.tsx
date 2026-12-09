"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { ChoiceChips } from "@/components/choice-chips";
import TimeWindowSlider from "@/components/ui/time-window-slider";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { COURSE_COLOR } from "@/lib/sticker";
import { hariIniWib, wibToDate } from "@/lib/time";
import { MODE_LABEL, type Course, type Mode, type Task } from "@/lib/types";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const UMUM = "umum";

const schema = z
  .object({
    course_id: z.string().min(1, "Pilih matkulnya dulu"),
    task: z.string().min(1, "Pilih tugasnya, atau Belajar umum"),
    tanggal: z.string().min(1, "Pilih tanggalnya"),
    jam: z.tuple([z.number(), z.number()]),
    mode: z.enum(["online", "offline", "bebas"]),
    lokasi: z.string().max(80, "Catatan lokasi maksimal 80 huruf"),
  })
  .refine((v) => wibToDate(v.tanggal, v.jam[1]).getTime() > Date.now() + 30 * 60_000, {
    path: ["jam"],
    message: "Jam selesainya udah lewat. Geser ke jam yang belum lewat ya",
  });

type Values = z.infer<typeof schema>;
type Errors = Partial<Record<keyof Values, string>>;

/** Urutan kotak di form, dari atas ke bawah: dipakai untuk loncat ke kotak pertama yang belum benar. */
const URUTAN: Array<keyof Values> = ["course_id", "task", "tanggal", "jam", "mode", "lokasi"];
const kotakId = (k: keyof Values) => `kotak-${k}`;

function nextDays(n: number) {
  const today = hariIniWib();
  const [y, m, d] = today.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1, d + i));
    const ymd = date.toISOString().slice(0, 10);
    const label =
      i === 0 ? "Hari ini" : i === 1 ? "Besok" : date.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    return { value: ymd, label };
  });
}

/** A tugas can be picked for a Rencana on or before its SCELE deadline; past ones disappear by themselves. */
function openOn(t: Task, ymd: string) {
  return !t.deadline || t.deadline.slice(0, 10) >= ymd;
}

/** "Tugas Mandiri 8 · s.d. 7 Des" */
function taskLabel(t: Task) {
  if (!t.deadline) return t.judul;
  const [y, m, d] = t.deadline.slice(0, 10).split("-").map(Number);
  const when = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
  return `${t.judul} · s.d. ${when}`;
}

function FieldError({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} role="alert" className="text-sm font-semibold text-destructive">
      {text}
    </p>
  ) : null;
}

type HasilPython =
  | { kind: "ok"; id: string }
  | { kind: "tidak-valid"; errors: Errors }
  | { kind: "lambat" }
  | { kind: "tidak-tersedia" };

/**
 * Simpan lewat API Python (`api/index.py`, POST /api/py/rencana): Python memvalidasi isian
 * dan menyimpan Rencana dengan token login pengguna. 422 = isian ditolak (pesan per kolom);
 * gangguan lain dianggap API tidak tersedia, dan form menyimpan langsung ke database.
 * Kalau API terlalu lama membalas, form tidak menyimpan ulang (Rencananya mungkin sudah masuk).
 */
async function simpanLewatPython(supabase: ReturnType<typeof createClient>, v: Values): Promise<HasilPython> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return { kind: "tidak-tersedia" };
  try {
    const res = await fetch("/api/py/rencana", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(v),
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) {
      const body = (await res.json()) as { id: string };
      return { kind: "ok", id: body.id };
    }
    if (res.status === 422) {
      const body = (await res.json()) as { errors?: Errors };
      if (body.errors) return { kind: "tidak-valid", errors: body.errors };
    }
    console.warn(`[rencana] API Python membalas ${res.status}, simpan langsung ke database`);
  } catch (e) {
    if (e instanceof DOMException && e.name === "TimeoutError") return { kind: "lambat" };
    console.warn("[rencana] API Python tidak bisa dihubungi, simpan langsung ke database", e);
  }
  return { kind: "tidak-tersedia" };
}

/** Rencana Nugas form (PRD F4, DESIGN.md §6 "Form Rencana"). */
export function RencanaForm({
  courses,
  tasks,
  submitLabel = "Simpan Rencana",
  onSaved,
}: {
  courses: Course[];
  tasks: Task[];
  submitLabel?: string;
  onSaved: (planId: string) => void;
}) {
  const days = useMemo(() => nextDays(14), []);
  const [v, setV] = useState<Values>({
    course_id: courses.length === 1 ? courses[0].id : "",
    task: "",
    tanggal: days[1].value,
    jam: [13 * 60, 16 * 60],
    mode: "bebas",
    lokasi: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sorot, setSorot] = useState<keyof Values | null>(null);
  const reduced = useReducedMotion();
  const sorotTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(sorotTimer.current), []);

  /** Gulir ke kotak pertama yang belum diisi/salah, fokuskan, dan sorot sebentar. */
  function lompatKe(errs: Errors) {
    const k = URUTAN.find((key) => errs[key]);
    if (!k) return;
    setSorot(k);
    clearTimeout(sorotTimer.current);
    sorotTimer.current = setTimeout(() => setSorot(null), 1600);
    requestAnimationFrame(() => {
      const el = document.getElementById(kotakId(k));
      if (!el) return;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      el.querySelector<HTMLElement>("input, button, [tabindex]")?.focus({ preventScroll: true });
    });
  }
  const kotak = (k: keyof Values, extra = "space-y-2") =>
    `${extra} scroll-mt-24 rounded-[16px] transition-shadow duration-300 ${sorot === k ? "ring-4 ring-destructive/40 ring-offset-4 ring-offset-background" : ""}`;
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));

  const courseTasks = tasks.filter((t) => t.course_id === v.course_id && openOn(t, v.tanggal));
  const pickTanggal = (tanggal: string) =>
    setV((p) => {
      const chosen = tasks.find((t) => t.id === p.task);
      return { ...p, tanggal, task: chosen && !openOn(chosen, tanggal) ? "" : p.task };
    });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setServerError(null);
    const supabase = createClient();
    // Semua pengecekan isian dilakukan API Python (api/_rencana.py) sebelum disimpan.
    const python = await simpanLewatPython(supabase, v);
    if (python.kind === "ok") {
      setBusy(false);
      setErrors({});
      onSaved(python.id);
      return;
    }
    if (python.kind === "tidak-valid") {
      setBusy(false);
      setErrors(python.errors);
      lompatKe(python.errors);
      // Tanggal dan mode tidak punya baris pesan sendiri di form, jadi tampilkan di atas tombol.
      const lain = python.errors.tanggal ?? python.errors.mode;
      if (lain) setServerError(lain);
      return;
    }
    if (python.kind === "lambat") {
      setBusy(false);
      setServerError("Server lagi lambat. Rencananya mungkin udah tersimpan, buka halaman Cari dulu sebelum nyimpen ulang.");
      return;
    }
    // API Python tidak bisa dihubungi: cek isian di browser dengan aturan yang sama,
    // lalu simpan langsung ke database (RLS tetap berlaku).
    const parsed = schema.safeParse(v);
    if (!parsed.success) {
      const errs: Errors = {};
      for (const issue of parsed.error.issues) errs[issue.path[0] as keyof Values] ??= issue.message;
      setBusy(false);
      setErrors(errs);
      lompatKe(errs);
      return;
    }
    setErrors({});
    const { data: auth } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("plans")
      .insert({
        owner_id: auth.user!.id,
        course_id: v.course_id,
        task_id: v.task === UMUM ? null : v.task,
        mulai: wibToDate(v.tanggal, v.jam[0]).toISOString(),
        selesai: wibToDate(v.tanggal, v.jam[1]).toISOString(),
        mode: v.mode,
        catatan_lokasi: v.mode === "online" ? null : v.lokasi.trim() || null,
      })
      .select("id")
      .single();
    setBusy(false);
    if (error) {
      setServerError("Rencana belum tersimpan. Cek koneksi lalu coba lagi.");
      return;
    }
    onSaved(data.id);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <section id={kotakId("course_id")} className={kotak("course_id")}>
        <h2 className="text-lg font-semibold">Matkul</h2>
        <ChoiceChips
          label="Matkul"
          options={courses.map((c) => ({ value: c.id, label: c.singkatan, color: COURSE_COLOR[c.warna_stiker] }))}
          value={v.course_id ? [v.course_id] : []}
          onChange={([id]) => setV((p) => ({ ...p, course_id: id, task: "" }))}
        />
        <FieldError id="err-course" text={errors.course_id} />
      </section>

      {v.course_id ? (
        <section id={kotakId("task")} className={kotak("task")}>
          <h2 className="text-lg font-semibold">Tugas</h2>
          <ChoiceChips
            label="Tugas"
            options={[...courseTasks.map((t) => ({ value: t.id, label: taskLabel(t) })), { value: UMUM, label: "Belajar umum" }]}
            value={v.task ? [v.task] : []}
            onChange={([t]) => set("task", t)}
          />
          <FieldError id="err-task" text={errors.task} />
        </section>
      ) : null}

      <section id={kotakId("tanggal")} className={kotak("tanggal")}>
        <h2 className="text-lg font-semibold">Tanggal</h2>
        <div className="-mx-4 overflow-x-auto px-4 pb-1">
          <ChoiceChips label="Tanggal" options={days} value={[v.tanggal]} onChange={([d]) => pickTanggal(d)} className="w-max flex-nowrap" />
        </div>
      </section>

      <section id={kotakId("jam")} className={kotak("jam", "space-y-1")}>
        <TimeWindowSlider value={v.jam} onChange={(j) => set("jam", j)} label="Jam nugas" />
        <FieldError id="err-jam" text={errors.jam} />
      </section>

      <section id={kotakId("mode")} className={kotak("mode")}>
        <h2 className="text-lg font-semibold">Mode</h2>
        <div role="radiogroup" aria-label="Mode belajar" className="grid grid-cols-3 rounded-[16px] border-2 border-ink bg-white p-1">
          {(["online", "offline", "bebas"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={v.mode === m}
              onClick={() => set("mode", m)}
              className={`min-h-11 rounded-[12px] font-bold transition-colors ${v.mode === m ? "bg-cobalt text-white" : "hover:bg-sunny-50"}`}
            >
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>
      </section>

      {v.mode !== "online" ? (
        <section id={kotakId("lokasi")} className={kotak("lokasi")}>
          <label htmlFor="lokasi" className="text-lg font-semibold">
            Catatan lokasi <span className="text-sm font-normal text-muted-foreground">(opsional)</span>
          </label>
          <input
            id="lokasi"
            value={v.lokasi}
            onChange={(e) => set("lokasi", e.target.value)}
            placeholder="mis. Perpus Fasilkom lt. 2"
            aria-describedby={errors.lokasi ? "err-lokasi" : undefined}
            className="min-h-11 w-full rounded-[10px] border-2 border-ink bg-white px-3 text-base"
          />
          <FieldError id="err-lokasi" text={errors.lokasi} />
        </section>
      ) : null}

      {serverError ? (
        <p role="alert" className="rounded-[10px] border-2 border-destructive bg-pink-50 p-3 text-sm font-semibold">
          {serverError}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? "Mengecek…" : submitLabel}
      </Button>
    </form>
  );
}
