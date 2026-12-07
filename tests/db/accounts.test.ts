import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { saveCoursesAndTags } from "@/lib/profile";
import { admin, at, course, deck, makePlan, makeUser } from "./helpers";

const anonClient = () => createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, { auth: { persistSession: false } });

async function signUp(nama: string) {
  const db = anonClient();
  const email = `daftar-${randomUUID()}@test.local`;
  const { data, error } = await db.auth.signUp({ email, password: "password-aman-1", options: { data: { nama_panggilan: nama } } });
  if (error) throw error;
  return { db, id: data.user!.id, email, session: data.session };
}

describe("Email + password accounts", () => {
  it("sign-up logs the user straight in and uses the typed nama panggilan", async () => {
    const u = await signUp("Budi Santoso");
    expect(u.session).not.toBeNull(); // Confirm email is off
    const { data } = await u.db.from("profiles").select("nama_panggilan,is_demo,is_seed,onboarded_at").eq("id", u.id).single();
    expect(data).toEqual({ nama_panggilan: "Budi Santoso", is_demo: false, is_seed: false, onboarded_at: null });
  });

  it("cuts a very long nama panggilan to 30 characters", async () => {
    const u = await signUp("x".repeat(45));
    const { data } = await u.db.from("profiles").select("nama_panggilan").eq("id", u.id).single();
    expect(data!.nama_panggilan).toHaveLength(30);
  });

  it("rejects a second sign-up with the same email", async () => {
    const first = await signUp("Pertama");
    const again = await anonClient().auth.signUp({ email: first.email, password: "password-lain-2" });
    // Supabase hides whether an email exists: either an error or a user with no identities
    expect(Boolean(again.error) || again.data.user?.identities?.length === 0).toBe(true);
  });

  it("wrong password gets invalid_credentials", async () => {
    const u = await signUp("Salah Password");
    const { error } = await anonClient().auth.signInWithPassword({ email: u.email, password: "bukan-password-ini" });
    expect(error?.code).toBe("invalid_credentials");
  });

  it("a real account sees other real accounts and never seed users (Q1 = a)", async () => {
    const a = await signUp("Akun A");
    const b = await signUp("Akun B");
    const seed = await makeUser({ seed: true });
    const kalk = await course("KALK1");
    for (const u of [a, b]) {
      await u.db.from("plans").insert({ owner_id: u.id, course_id: kalk, mulai: at(9), selesai: at(12) });
    }
    const seedPlan = await makePlan(seed, { mulai: at(9), selesai: at(12) });
    const cards = await deck({ id: a.id, db: a.db });
    const owners = cards.map((c) => c.owner_id);
    expect(owners).toContain(b.id);
    expect(cards.map((c) => c.target_plan_id)).not.toContain(seedPlan);
  });
});

describe("Edit profil", () => {
  it("saves nama, angkatan, bio and avatar for yourself", async () => {
    const me = await makeUser();
    const { error } = await me.db
      .from("profiles")
      .update({ nama_panggilan: "Nama Baru", angkatan: 2025, bio: "Suka nugas pagi.", avatar_key: "acak-123" })
      .eq("id", me.id);
    expect(error).toBeNull();
    const { data } = await admin().from("profiles").select("nama_panggilan,angkatan,bio,avatar_key").eq("id", me.id).single();
    expect(data).toEqual({ nama_panggilan: "Nama Baru", angkatan: 2025, bio: "Suka nugas pagi.", avatar_key: "acak-123" });
  });

  it("rejects an empty nama, a bio over 160 characters, and an odd angkatan", async () => {
    const me = await makeUser();
    for (const patch of [{ nama_panggilan: "   " }, { bio: "b".repeat(161) }, { angkatan: 1999 }]) {
      const { error } = await me.db.from("profiles").update(patch).eq("id", me.id);
      expect(error, JSON.stringify(patch)).not.toBeNull();
    }
  });

  it("cannot edit someone else's profile", async () => {
    const me = await makeUser();
    const other = await makeUser();
    await me.db.from("profiles").update({ nama_panggilan: "Dibajak" }).eq("id", other.id);
    const { data } = await admin().from("profiles").select("nama_panggilan").eq("id", other.id).single();
    expect(data!.nama_panggilan).not.toBe("Dibajak");
  });

  it("replaces matkul and gaya belajar exactly (un-ticking removes)", async () => {
    const me = await makeUser();
    const [kalk, ddp, psd] = await Promise.all([course("KALK1"), course("DDP1"), course("PSD")]);
    expect(await saveCoursesAndTags(me.db, me.id, [kalk, ddp], ["pomodoro", "night_owl"])).toBeNull();
    expect(await saveCoursesAndTags(me.db, me.id, [ddp, psd], ["suka_diskusi"])).toBeNull();
    const [{ data: courses }, { data: tags }] = await Promise.all([
      admin().from("profile_courses").select("course_id").eq("profile_id", me.id),
      admin().from("profile_tags").select("tag_key").eq("profile_id", me.id),
    ]);
    expect(courses!.map((c) => c.course_id).sort()).toEqual([ddp, psd].sort());
    expect(tags!.map((t) => t.tag_key)).toEqual(["suka_diskusi"]);
  });

  it("removing a matkul keeps its active Rencana (Q8)", async () => {
    const me = await makeUser();
    const [kalk, ddp] = await Promise.all([course("KALK1"), course("DDP1")]);
    await saveCoursesAndTags(me.db, me.id, [kalk, ddp], ["pomodoro"]);
    const plan = await makePlan(me, { kode: "KALK1", mulai: at(9), selesai: at(12) });
    await saveCoursesAndTags(me.db, me.id, [ddp], ["pomodoro"]);
    const { data } = await admin().from("plans").select("status").eq("id", plan).single();
    expect(data!.status).toBe("aktif");
  });
});

describe("Tugas dari SCELE", () => {
  it("every matkul has Belajar UAS, and SCELE tasks carry a short label and deadline", async () => {
    const { data } = await admin().from("tasks").select("judul,singkatan,deadline,courses(kode)");
    const uas = (data ?? []).filter((t) => t.judul === "Belajar UAS");
    expect(uas).toHaveLength(5);
    const ti4 = (data ?? []).find((t) => t.judul.startsWith("Tugas Individu 4"));
    expect(ti4?.singkatan).toBe("TI-4");
    expect(String(ti4?.deadline).slice(0, 10)).toBe("2026-12-08");
    expect((data ?? []).some((t) => t.judul === "Lab DDP 9")).toBe(false); // fictional tasks removed
  });

  it("demo slots point at Belajar UAS", async () => {
    const { data } = await admin().from("demo_anchors").select("tasks(judul)");
    expect((data ?? []).map((a) => (a.tasks as unknown as { judul: string } | null)?.judul)).toEqual(["Belajar UAS", "Belajar UAS"]);
  });
});
