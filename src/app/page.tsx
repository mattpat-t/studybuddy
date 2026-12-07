import Link from "next/link";
import { CalendarPlus, Layers, MessagesSquare } from "lucide-react";
import { DemoButton } from "@/components/auth-buttons";
import { CardFan, type FanCard } from "@/components/card-fan";
import { Logo } from "@/components/logo";
import { PeelSticker } from "@/components/peel-sticker";
import { LOGO_ART } from "@/lib/sticker-art";
import { StickerFooter } from "@/components/sticker-footer";
import { Button } from "@/components/ui/button";

const FAN: FanCard[] = [
  { name: "Nadia", seed: "seed-3", matkul: "Kalkulus", tugas: "TI-4 Integral Tentu", jam: "Rab 13.00–17.00", bg: "var(--sunny)" },
  { name: "Raka", seed: "seed-7", matkul: "DDP 1", tugas: "Lab DDP 9", jam: "Kam 19.00–22.00", bg: "var(--cobalt-50)" },
  { name: "Sinta", seed: "seed-11", matkul: "MatDis", tugas: "PR 6: Relasi Rekurens", jam: "Jum 09.00–12.00", bg: "var(--pink-50)" },
  { name: "Bima", seed: "seed-15", matkul: "PSD", tugas: "Praktikum Flip-Flop", jam: "Sab 14.00–18.00", bg: "var(--mint-50)" },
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
        <CardFan cards={FAN} note="sama-sama TI-4 · bareng 3 jam" />
      </section>

      <section aria-labelledby="cara-kerja-title" id="cara-kerja" className="scroll-mt-6 py-10">
        <h2 id="cara-kerja-title" className="text-center text-3xl font-bold">
          Cara kerjanya
        </h2>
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

      <section aria-label="Stiker StudyBuddy" className="grid items-center gap-6 py-10 md:grid-cols-2">
        <div className="space-y-2 md:order-2">
          <h2 className="text-3xl font-bold">Nugas bareng, dapet stiker</h2>
          <p className="text-lg text-muted-foreground">
            Abis Sesi selesai, temen nugasmu bisa nempelin stiker kudos kayak &ldquo;Penjelas handal&rdquo; atau &ldquo;Bawa snack&rdquo;. Nggak ada rating bintang.
          </p>
          <p className="font-hand text-2xl text-cobalt">
            <span className="md:hidden">coba kelupas stikernya ↓</span>
            <span className="hidden md:inline">← coba kelupas stikernya</span>
          </p>
        </div>
        <PeelSticker
          art={LOGO_ART}
          label="Stiker logo StudyBuddy yang bisa dikelupas"
          className="mx-auto aspect-square w-full max-w-[320px]"
          fallback={<Logo className="scale-150" />}
        >
          <p className="font-hand text-3xl text-ink">Selamat nugas!</p>
        </PeelSticker>
      </section>

      <StickerFooter />
    </main>
  );
}
