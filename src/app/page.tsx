import Link from "next/link";
import { CalendarPlus, Layers, MessagesSquare } from "lucide-react";
import { DemoButton } from "@/components/auth-buttons";
import { Avatar } from "@/components/avatar";
import { Logo } from "@/components/logo";
import { ScribbleArrow } from "@/components/stickers";
import { Button } from "@/components/ui/button";

// Temporary landing (F9). Card Fan and Sticker Footer from 21st replace the hero stack and footer on day 3.
const PREVIEW = [
  { name: "Nadia", seed: "seed-3", tugas: "TI-4 Integral Tentu", matkul: "Kalkulus", bg: "var(--sunny)", rot: "-8deg", x: "-38%" },
  { name: "Raka", seed: "seed-7", tugas: "Lab DDP 9", matkul: "DDP 1", bg: "var(--cobalt-50)", rot: "6deg", x: "38%" },
  { name: "Sinta", seed: "seed-11", tugas: "PR 6: Relasi Rekurens", matkul: "MatDis", bg: "var(--pink-50)", rot: "-1deg", x: "0%" },
];

const STEPS = [
  { icon: CalendarPlus, title: "Bikin Rencana", body: "Pilih matkul, tugas, dan jam kamu mau nugas.", bg: "var(--sunny)" },
  { icon: Layers, title: "Swipe kartu", body: "Lihat siapa yang ngerjain hal sama di jam yang cocok.", bg: "var(--bubblegum)" },
  { icon: MessagesSquare, title: "Janjian di chat", body: "Match, lalu atur tempat atau link meet bareng.", bg: "var(--mint)" },
];

export default function Landing() {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4">
      <header className="flex items-center justify-between py-4">
        <Logo size="sm" />
        <Button asChild variant="outline" size="sm">
          <Link href="/masuk">Masuk</Link>
        </Button>
      </header>

      <section className="grid items-center gap-10 py-8 md:grid-cols-2 md:py-16">
        <div className="space-y-5">
          <p className="inline-block -rotate-2 rounded-full border-2 border-ink bg-sunny px-3 py-1 font-heading text-sm font-bold">Buat anak Fasilkom UI</p>
          <h1 className="text-4xl font-bold md:text-5xl">
            Cari temen nugas yang matkulnya sama dan <span className="text-cobalt">jamnya cocok.</span>
          </h1>
          <p className="text-lg text-muted-foreground">Nggak perlu nanya satu-satu di grup angkatan. Bikin Rencana, swipe, langsung janjian.</p>
          <div className="grid max-w-sm gap-3">
            <DemoButton />
            <Button asChild variant="outline" size="lg">
              <Link href="/masuk">Masuk pakai Google</Link>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto h-[340px] w-full max-w-[420px]" aria-label="Contoh kartu temen nugas" role="img">
          {PREVIEW.map((p) => (
            <div
              key={p.name}
              className="sticker-card absolute top-6 left-1/2 w-56 space-y-2 p-4"
              style={{ background: p.bg, transform: `translateX(calc(-50% + ${p.x})) rotate(${p.rot})` }}
            >
              <Avatar name={p.name} seed={p.seed} size={56} />
              <p className="font-heading text-xl font-bold">{p.name}</p>
              <p className="text-sm font-semibold">{p.matkul} · {p.tugas}</p>
            </div>
          ))}
          <p className="absolute right-2 bottom-2 flex rotate-[-4deg] items-center gap-1 font-hand text-2xl text-cobalt">
            <ScribbleArrow /> sama-sama TI-4 · bareng 3 jam
          </p>
        </div>
      </section>

      <section aria-labelledby="cara-kerja" className="py-10">
        <h2 id="cara-kerja" className="text-center text-3xl font-bold">Cara kerjanya</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.title} className="sticker-card space-y-3 p-5" style={{ rotate: `${[-1.5, 1, -0.5][i]}deg` }}>
                <span className="sticker inline-grid size-12 place-items-center rounded-full font-heading text-xl font-bold" style={{ background: s.bg }}>
                  {i + 1}
                </span>
                <h3 className="flex items-center gap-2 text-xl font-bold">
                  <Icon className="size-5" aria-hidden /> {s.title}
                </h3>
                <p className="text-muted-foreground">{s.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <footer className="mt-10 mb-6 rounded-[24px] border-2 border-ink bg-cobalt p-6 text-white">
        <p className="font-hand text-3xl">StudyBuddy</p>
        <p className="text-white/85">Dibuat buat tugas kuliah, dengan banyak stiker.</p>
      </footer>
    </main>
  );
}
