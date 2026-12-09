"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Link2, LogOut, MapPin, MoreHorizontal, SendHorizontal, ShieldOff, Flag, Sticker, Video } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { CourseBadge } from "@/components/stickers";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { kudosWindowOpen, type SessionRow } from "@/lib/sessions";
import { jam, tanggalPendek } from "@/lib/time";
import { MODE_LABEL, type KudosSticker as KS } from "@/lib/types";
import { KudosSheet } from "./kudos-sheet";

export type Message = { id: string; sender_id: string | null; isi: string; jenis: "teks" | "balasan_cepat" | "sistem"; created_at: string };

const QUICK = ["Otw! 🏃", "Telat 10 menit", "Udah di lokasi"];

export function ChatRoom({
  session,
  initialMessages,
  me,
  stickers,
  kudosGivenTo,
}: {
  session: SessionRow;
  initialMessages: Message[];
  me: { id: string; isDemo: boolean };
  stickers: KS[];
  kudosGivenTo: string[];
}) {
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState(false);
  const [kudosOpen, setKudosOpen] = useState(false);
  const [editLink, setEditLink] = useState(false);
  const [link, setLink] = useState(session.link_meet ?? "");
  const [lokasi, setLokasi] = useState(session.lokasi ?? "");
  const listRef = useRef<HTMLOListElement>(null);

  const members = new Map(session.session_members.map((m) => [m.profile_id, m]));
  const others = session.session_members.filter((m) => m.profile_id !== me.id);
  const iAmHost = members.get(me.id)?.peran === "host";
  const kudosOpenWindow = kudosWindowOpen(session);
  const canChat = session.status === "aktif";

  // Realtime: new messages in this Sesi (RLS limits delivery to members).
  useEffect(() => {
    const channel = supabase
      .channel(`sesi:${session.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `session_id=eq.${session.id}` }, (payload) => {
        const m = payload.new as Message;
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        void supabase.from("session_reads").upsert({ session_id: session.id, profile_id: me.id, last_read_at: new Date().toISOString() }).then();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, session.id, me.id]);

  // Demo: a seed member says hi a few seconds after opening a fresh Sesi (Q16).
  useEffect(() => {
    if (!me.isDemo || !canChat) return;
    const seedSpoke = initialMessages.some((m) => m.sender_id && m.sender_id !== me.id);
    if (seedSpoke) return;
    const t = setTimeout(() => void supabase.rpc("demo_seed_reply", { p_session: session.id }).then(), 2500);
    return () => clearTimeout(t);
  }, [me.isDemo, me.id, canChat, initialMessages, supabase, session.id]);

  // Pesan terbaru di-scroll ke atas kotak input (scroll-mb-60 menyisakan ruang untuk input + navigasi bawah).
  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length]);

  async function send(isi: string, jenis: "teks" | "balasan_cepat" = "teks") {
    const body = isi.trim();
    if (!body) return;
    const optimistic: Message = { id: `tmp-${crypto.randomUUID()}`, sender_id: me.id, isi: body, jenis, created_at: new Date().toISOString() };
    setMessages((p) => [...p, optimistic]);
    setText("");
    const { data, error } = await supabase.from("messages").insert({ session_id: session.id, sender_id: me.id, isi: body, jenis }).select("id").single();
    if (error) {
      setMessages((p) => p.filter((m) => m.id !== optimistic.id));
      setText(body);
      toast("Pesan belum terkirim. Coba lagi ya.", "error");
      return;
    }
    setMessages((p) => p.map((m) => (m.id === optimistic.id ? { ...m, id: data.id } : m)).filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i));
  }

  async function saveDetails() {
    const { error } = await supabase.from("sessions").update({ link_meet: link.trim() || null, lokasi: lokasi.trim() || null }).eq("id", session.id);
    if (error) return toast("Detail Sesi belum tersimpan.", "error");
    setEditLink(false);
    toast("Detail Sesi diperbarui", "sukses");
    router.refresh();
  }

  async function toggleOpen() {
    const { error } = await supabase.from("sessions").update({ terbuka_grup: !session.terbuka_grup }).eq("id", session.id);
    if (error) return toast("Belum bisa diubah. Coba lagi ya.", "error");
    toast(session.terbuka_grup ? "Sesi ditutup buat grup" : "Sesi dibuka buat grup. Orang lain bisa gabung dari deck", "sukses");
    setMenu(false);
    router.refresh();
  }

  async function block(target: string, name: string) {
    await supabase.from("blocks").insert({ blocker_id: me.id, blocked_id: target });
    toast(`${name} diblokir. Kalian nggak akan saling lihat lagi.`);
    setMenu(false);
    router.refresh();
  }

  async function report(target: string, name: string) {
    await supabase.from("reports").insert({ pelapor_id: me.id, target_id: target, session_id: session.id, alasan: "Dilaporkan dari chat Sesi" });
    toast(`Laporan tentang ${name} terkirim. Makasih udah ngasih tahu.`);
    setMenu(false);
  }

  async function leave() {
    if (!confirm("Keluar dari Sesi ini? Rencanamu untuk Sesi ini ikut dibatalkan.")) return;
    const { data, error } = await supabase.rpc("leave_session", { p_session: session.id });
    if (error) return toast("Belum bisa keluar. Coba lagi ya.", "error");
    toast(data.result === "batal" ? "Kamu keluar. Sesi ini dibatalkan." : "Kamu keluar dari Sesi.");
    router.push("/sesi");
    router.refresh();
  }

  return (
    <main className="flex min-h-[calc(100dvh-6rem)] flex-col">
      <header className="sticky top-0 z-20 border-b-2 border-ink bg-paper/95 px-3 pt-3 pb-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <Link href="/sesi" aria-label="Kembali ke daftar Sesi" className="grid size-11 place-items-center rounded-full hover:bg-sunny-50">
            <ArrowLeft className="size-6" aria-hidden />
          </Link>
          <div className="flex -space-x-3">
            {others.slice(0, 3).map((m) => (
              <Avatar key={m.profile_id} name={m.profiles?.nama_panggilan ?? "?"} seed={m.profiles?.avatar_key} url={m.profiles?.avatar_url} size={40} />
            ))}
          </div>
          <h1 className="min-w-0 flex-1 truncate text-xl font-bold">
            {others.length === 1 ? others[0].profiles?.nama_panggilan : `${others.length + 1} orang`}
          </h1>
          <div className="relative">
            <button type="button" aria-label="Menu Sesi" aria-expanded={menu} onClick={() => setMenu(!menu)} className="grid size-11 place-items-center rounded-full hover:bg-sunny-50">
              <MoreHorizontal className="size-6" aria-hidden />
            </button>
            {menu ? (
              <div role="menu" className="sticker-card absolute right-0 z-30 mt-2 w-64 overflow-hidden p-1 text-[15px]">
                {iAmHost && canChat ? (
                  <button role="menuitem" type="button" onClick={toggleOpen} className="flex min-h-11 w-full items-center gap-2 rounded-[10px] px-3 font-semibold hover:bg-sunny-50">
                    {session.terbuka_grup ? "Tutup buat grup" : "Buka buat grup"}
                  </button>
                ) : null}
                {others.map((m) => (
                  <div key={m.profile_id} className="border-t border-ink/10 first:border-0">
                    <button role="menuitem" type="button" onClick={() => block(m.profile_id, m.profiles?.nama_panggilan ?? "")} className="flex min-h-11 w-full items-center gap-2 rounded-[10px] px-3 font-semibold text-destructive hover:bg-pink-50">
                      <ShieldOff className="size-5" aria-hidden /> Blokir {m.profiles?.nama_panggilan}
                    </button>
                    <button role="menuitem" type="button" onClick={() => report(m.profile_id, m.profiles?.nama_panggilan ?? "")} className="flex min-h-11 w-full items-center gap-2 rounded-[10px] px-3 font-semibold hover:bg-pink-50">
                      <Flag className="size-5" aria-hidden /> Laporkan {m.profiles?.nama_panggilan}
                    </button>
                  </div>
                ))}
                {canChat ? (
                  <button role="menuitem" type="button" onClick={leave} className="flex min-h-11 w-full items-center gap-2 rounded-[10px] border-t border-ink/10 px-3 font-semibold hover:bg-sunny-50">
                    <LogOut className="size-5" aria-hidden /> Keluar dari Sesi
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Pinned Sesi card */}
        <section aria-label="Detail Sesi" className="sticker-card mt-3 space-y-1.5 bg-white p-3 text-[15px]">
          <div className="flex items-center gap-2">
            {session.courses ? <CourseBadge course={session.courses} tilt={false} className="text-xs" /> : null}
            <span className="truncate font-semibold">{session.tasks?.judul ?? "Belajar umum"}</span>
            {session.status === "batal" ? <span className="ml-auto rounded-full bg-pink-50 px-2 text-xs font-bold">Batal</span> : null}
          </div>
          <p className="flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden /> {tanggalPendek(session.mulai)} · {jam(session.mulai)}–{jam(session.selesai)} · {MODE_LABEL[session.mode]}
          </p>
          {editLink ? (
            <div className="space-y-2 pt-1">
              {session.mode !== "online" ? (
                <label className="block text-sm font-semibold">
                  Tempat
                  <input value={lokasi} onChange={(e) => setLokasi(e.target.value)} className="mt-1 min-h-11 w-full rounded-[10px] border-2 border-ink px-3 font-normal" />
                </label>
              ) : null}
              <label className="block text-sm font-semibold">
                Link meet
                <input value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" placeholder="https://meet.google.com/…" className="mt-1 min-h-11 w-full rounded-[10px] border-2 border-ink px-3 font-normal" />
              </label>
              <div className="flex gap-2">
                <Button size="sm" onClick={saveDetails}>Simpan</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditLink(false)}>Batal</Button>
              </div>
            </div>
          ) : (
            <>
              {session.lokasi ? (
                <p className="flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden /> {session.lokasi}
                </p>
              ) : null}
              {session.link_meet ? (
                <a href={session.link_meet} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold text-cobalt underline">
                  <Video className="size-4" aria-hidden /> Buka link meet
                </a>
              ) : null}
              {iAmHost && canChat ? (
                <button type="button" onClick={() => setEditLink(true)} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-cobalt">
                  <Link2 className="size-4" aria-hidden /> {session.link_meet || session.lokasi ? "Ubah tempat / link" : session.mode === "online" ? "Tambah link meet" : "Tambah tempat"}
                </button>
              ) : null}
            </>
          )}
          {kudosOpenWindow ? (
            <Button size="sm" variant="sunny" className="mt-1" onClick={() => setKudosOpen(true)}>
              <Sticker aria-hidden /> Kasih kudos
            </Button>
          ) : null}
        </section>
      </header>

      <ol ref={listRef} aria-live="polite" aria-label="Chat Sesi" className="flex-1 space-y-2 px-3 py-4 [&>li]:scroll-mb-60">
        {messages.map((m) => {
          if (m.jenis === "sistem" || !m.sender_id) {
            return (
              <li key={m.id} className="text-center font-hand text-lg text-muted-foreground">
                {m.isi}
              </li>
            );
          }
          const mine = m.sender_id === me.id;
          const who = members.get(m.sender_id)?.profiles;
          return (
            <li key={m.id} className={`flex items-end gap-2 ${mine ? "justify-end" : ""}`}>
              {!mine ? <Avatar name={who?.nama_panggilan ?? "?"} seed={who?.avatar_key} url={who?.avatar_url} size={30} /> : null}
              <div
                className={`max-w-[78%] rounded-[18px] border-2 border-ink px-3.5 py-2 text-[15px] ${
                  mine ? "rounded-br-[6px] bg-cobalt text-white" : "rounded-bl-[6px] bg-white"
                }`}
              >
                {!mine && others.length > 1 ? <p className="text-xs font-bold text-muted-foreground">{who?.nama_panggilan}</p> : null}
                <p className="break-words">{m.isi}</p>
                <p className={`mt-0.5 text-right text-[11px] ${mine ? "text-white/80" : "text-muted-foreground"}`}>{jam(m.created_at)}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {canChat ? (
        <div className="sticky bottom-24 border-t-2 border-ink bg-paper px-3 pt-2 pb-2">
          <div role="group" aria-label="Balasan cepat" className="-mx-3 mb-2 flex gap-2 overflow-x-auto px-3">
            {QUICK.map((q) => (
              <button key={q} type="button" onClick={() => send(q, "balasan_cepat")} className="min-h-11 shrink-0 rounded-full border-2 border-ink bg-sunny-50 px-3.5 text-sm font-bold hover:bg-sunny">
                {q}
              </button>
            ))}
          </div>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send(text);
            }}
          >
            <label htmlFor="pesan" className="sr-only">
              Tulis pesan
            </label>
            <input
              id="pesan"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pesan…"
              maxLength={1000}
              autoComplete="off"
              className="min-h-11 flex-1 rounded-full border-2 border-ink bg-white px-4 text-base"
            />
            <Button type="submit" size="icon" aria-label="Kirim pesan" className="rounded-full" disabled={!text.trim()}>
              <SendHorizontal aria-hidden />
            </Button>
          </form>
        </div>
      ) : (
        <p className="px-4 pb-4 text-center text-sm text-muted-foreground">Sesi ini dibatalkan, chat-nya cuma bisa dibaca.</p>
      )}

      {kudosOpen ? (
        <KudosSheet
          sessionId={session.id}
          members={others}
          stickers={stickers}
          alreadyGiven={kudosGivenTo}
          onClose={() => {
            setKudosOpen(false);
            router.refresh();
          }}
        />
      ) : null}
    </main>
  );
}
