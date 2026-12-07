"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shuffle } from "lucide-react";
import { z } from "zod";
import { Avatar } from "@/components/avatar";
import { ChoiceChips } from "@/components/choice-chips";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { ANGKATAN, randomAvatarKey, saveCoursesAndTags } from "@/lib/profile";
import { COURSE_COLOR } from "@/lib/sticker";
import { createClient } from "@/lib/supabase/client";
import type { Course, StyleTag } from "@/lib/types";

const BIO_MAX = 160;

const schema = z.object({
  nama: z.string().trim().min(1, "Nama panggilan nggak boleh kosong").max(30, "Nama panggilan maksimal 30 huruf"),
  angkatan: z.number({ message: "Pilih angkatanmu" }),
  bio: z.string().max(BIO_MAX, `Bio maksimal ${BIO_MAX} huruf`),
  courses: z.array(z.string()).min(1, "Pilih minimal 1 matkul"),
  tags: z.array(z.string()).min(1, "Pilih 1–3 stiker gaya belajar").max(3, "Maksimal 3 stiker"),
});
type Errors = Partial<Record<keyof z.infer<typeof schema>, string>>;

function FieldError({ text }: { text?: string }) {
  return text ? (
    <p role="alert" className="text-sm font-semibold text-destructive">
      {text}
    </p>
  ) : null;
}

/** Edit profil (Q7): everything the user can change about themselves, plus "Acak avatar". No photo upload. */
export function EditProfileForm({
  profile,
  courses,
  tags,
  initialCourses,
  initialTags,
}: {
  profile: { id: string; nama_panggilan: string; angkatan: number | null; bio: string | null; avatar_key: string | null; avatar_url: string | null };
  courses: Course[];
  tags: StyleTag[];
  initialCourses: string[];
  initialTags: string[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [nama, setNama] = useState(profile.nama_panggilan);
  const [angkatan, setAngkatan] = useState<number | null>(profile.angkatan);
  const [bio, setBio] = useState(profile.bio ?? "");
  // No avatar_key means the avatar is drawn from the name; keep that until the user shuffles.
  const [avatarKey, setAvatarKey] = useState<string | null>(profile.avatar_key);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [myCourses, setMyCourses] = useState(initialCourses);
  const [myTags, setMyTags] = useState(initialTags);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ nama, angkatan: angkatan ?? undefined, bio, courses: myCourses, tags: myTags });
    if (!parsed.success) {
      const errs: Errors = {};
      for (const i of parsed.error.issues) errs[i.path[0] as keyof Errors] ??= i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setServerError(null);
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        nama_panggilan: parsed.data.nama,
        angkatan: parsed.data.angkatan,
        bio: parsed.data.bio.trim() || null,
        avatar_key: avatarKey,
        avatar_url: avatarUrl,
      })
      .eq("id", profile.id);
    const listError = error ? null : await saveCoursesAndTags(supabase, profile.id, parsed.data.courses, parsed.data.tags);
    setBusy(false);
    if (error || listError) {
      setServerError("Profil belum tersimpan. Cek koneksi lalu coba lagi.");
      return;
    }
    toast("Profil tersimpan", "sukses");
    router.push("/profil");
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-7 pb-4">
      <section className="flex items-center gap-4">
        <Avatar name={nama || "Kamu"} seed={avatarKey} url={avatarUrl} size={88} />
        <div className="space-y-1">
          <Button
            type="button"
            variant="sunny"
            size="sm"
            onClick={() => {
              setAvatarKey(randomAvatarKey());
              setAvatarUrl(null);
            }}
          >
            <Shuffle aria-hidden /> Acak avatar
          </Button>
          <p className="text-sm text-muted-foreground">Klik terus sampai nemu yang cocok.</p>
        </div>
      </section>

      <section className="space-y-1.5">
        <label htmlFor="nama" className="text-lg font-semibold">
          Nama panggilan
        </label>
        <input id="nama" value={nama} onChange={(e) => setNama(e.target.value)} maxLength={30} autoComplete="nickname" aria-invalid={!!errors.nama} className="min-h-11 w-full rounded-[10px] border-2 border-ink bg-white px-3 text-base" />
        <FieldError text={errors.nama} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Angkatan</h2>
        <ChoiceChips label="Angkatan" options={ANGKATAN.map((a) => ({ value: String(a), label: String(a) }))} value={angkatan ? [String(angkatan)] : []} onChange={([a]) => setAngkatan(Number(a))} />
        <FieldError text={errors.angkatan} />
      </section>

      <section className="space-y-1.5">
        <label htmlFor="bio" className="text-lg font-semibold">
          Bio <span className="text-sm font-normal text-muted-foreground">(opsional)</span>
        </label>
        <textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={BIO_MAX}
          rows={3}
          placeholder="mis. Suka nugas pagi, kalau buntu suka nanya."
          aria-describedby="bio-count"
          className="w-full rounded-[10px] border-2 border-ink bg-white px-3 py-2 text-base"
        />
        <p id="bio-count" className="text-right text-sm text-muted-foreground">
          {bio.length}/{BIO_MAX}
        </p>
        <FieldError text={errors.bio} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Matkul</h2>
        <ChoiceChips
          label="Matkul yang diambil"
          multiple
          options={courses.map((c) => ({ value: c.id, label: c.singkatan, color: COURSE_COLOR[c.warna_stiker] }))}
          value={myCourses}
          onChange={setMyCourses}
        />
        <FieldError text={errors.courses} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">
          Gaya belajar <span className="text-sm font-normal text-muted-foreground">(1–3)</span>
        </h2>
        <ChoiceChips label="Stiker gaya belajar" multiple max={3} options={tags.map((t) => ({ value: t.key, label: t.label }))} value={myTags} onChange={setMyTags} />
        <FieldError text={errors.tags} />
      </section>

      {serverError ? (
        <p role="alert" className="rounded-[10px] border-2 border-destructive bg-pink-50 p-3 text-sm font-semibold">
          {serverError}
        </p>
      ) : null}
      <div className="grid gap-3">
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan profil"}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/profil">Batal</Link>
        </Button>
      </div>
    </form>
  );
}
