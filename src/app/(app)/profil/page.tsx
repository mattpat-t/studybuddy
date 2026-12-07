import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMe } from "@/lib/me";
import { getReference } from "@/lib/reference";
import { Avatar } from "@/components/avatar";
import { CourseBadge, KudosSticker, StyleChip } from "@/components/stickers";
import { Logo } from "@/components/logo";
import { MODE_LABEL } from "@/lib/types";
import { PeelSticker } from "@/components/peel-sticker";
import { KUDOS_COLOR, kudosArt } from "@/lib/sticker-art";
import { SignOutButton } from "./sign-out";

export default async function ProfilPage() {
  const { supabase, profile } = await getMe();
  const { courses, tags, stickers } = await getReference();
  const [{ data: myCourses }, { data: myTags }, { data: kudos }] = await Promise.all([
    supabase.from("profile_courses").select("course_id").eq("profile_id", profile.id),
    supabase.from("profile_tags").select("tag_key").eq("profile_id", profile.id),
    supabase.from("kudos").select("id,stiker_key").eq("untuk_id", profile.id).order("created_at", { ascending: false }),
  ]);
  const courseIds = new Set((myCourses ?? []).map((c) => c.course_id));
  const tagLabel = new Map(tags.map((t) => [t.key, t.label]));
  const stickerLabel = new Map(stickers.map((s) => [s.key, s.label]));
  const counts = new Map<string, number>();
  for (const k of kudos ?? []) counts.set(k.stiker_key, (counts.get(k.stiker_key) ?? 0) + 1);
  const favorite = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  return (
    <main className="space-y-6 px-4 pt-5">
      <Logo size="sm" />
      <section className="sticker-card relative bg-mint-50 p-5 text-center">
        <Avatar name={profile.nama_panggilan} seed={profile.avatar_key} url={profile.avatar_url} size={104} className="mx-auto" />
        <h1 className="mt-3 text-3xl font-bold">{profile.nama_panggilan}</h1>
        <p className="text-muted-foreground">
          {profile.angkatan ? `Angkatan ${profile.angkatan} · ` : ""}Suka nugas {MODE_LABEL[profile.mode as keyof typeof MODE_LABEL].toLowerCase()}
        </p>
        {profile.bio ? <p className="mt-2 font-hand text-xl">“{profile.bio}”</p> : null}
        {profile.is_demo ? (
          <p className="mt-3 inline-block rounded-full border-2 border-ink bg-sunny px-3 py-0.5 text-sm font-bold">Akun demo · hilang dalam 24 jam</p>
        ) : null}
        {!profile.bio ? <p className="mt-2 text-sm text-muted-foreground">Belum ada bio. Tambahin biar temen nugas kenal kamu.</p> : null}
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link href="/profil/edit">
            <Pencil aria-hidden /> Edit profil
          </Link>
        </Button>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Matkul</h2>
        <div className="flex flex-wrap gap-3">
          {courses.filter((c) => courseIds.has(c.id)).map((c) => (
            <CourseBadge key={c.id} course={c} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Gaya belajar</h2>
        <div className="flex flex-wrap gap-2">
          {(myTags ?? []).map((t) => (
            <StyleChip key={t.tag_key} tag={t.tag_key} label={tagLabel.get(t.tag_key) ?? t.tag_key} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Koleksi kudos</h2>
        {favorite ? (
          <div className="sticker-card flex items-center gap-3 bg-sunny-50 p-3">
            <PeelSticker
              art={kudosArt(KUDOS_COLOR[favorite] ?? "#ffd23f")}
              label={`Stiker kudos favorit: ${stickerLabel.get(favorite)}. Bisa dikelupas`}
              backingText="KUDOS"
              className="aspect-square w-32 shrink-0"
              fallback={<KudosSticker stiker={favorite} label="" size={96} />}
            >
              <p className="font-hand text-xl">makasih!</p>
            </PeelSticker>
            <div>
              <p className="font-hand text-xl text-muted-foreground">paling sering dapet</p>
              <p className="font-heading text-2xl font-bold">{stickerLabel.get(favorite)}</p>
              <p className="text-sm text-muted-foreground">×{counts.get(favorite)} dari temen nugas</p>
            </div>
          </div>
        ) : null}
        {counts.size ? (
          <div className="sticker-card grid grid-cols-3 gap-4 bg-white bg-[radial-gradient(rgb(31_42_68/0.06)_1px,transparent_1px)] [background-size:14px_14px] p-5">
            {[...counts.entries()].map(([key, n]) => (
              <div key={key} className="relative">
                <KudosSticker stiker={key} label={stickerLabel.get(key) ?? key} />
                {n > 1 ? (
                  <span className="absolute -top-1 right-2 grid size-6 place-items-center rounded-full border-2 border-ink bg-white text-xs font-bold">×{n}</span>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-[24px] border-2 border-dashed border-ink/40 p-5 text-center font-hand text-xl">
            Album stikermu masih kosong. Nugas bareng dulu, nanti temen bisa nempelin kudos di sini.
          </p>
        )}
      </section>

      <SignOutButton />
    </main>
  );
}

// Per-user data on every request (Next 16 Cache Components).
export const instant = false;
