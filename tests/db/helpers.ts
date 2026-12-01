import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = () => process.env.SUPABASE_URL!;

export const admin = () =>
  createClient(url(), process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

export type TestUser = { id: string; db: SupabaseClient };

/** Creates a real auth user and returns a client signed in as them (RLS applies). */
export async function makeUser(opts: { seed?: boolean; demo?: boolean; tags?: string[] } = {}): Promise<TestUser> {
  const email = `t-${randomUUID()}@test.local`;
  const password = "test-password-123";
  const a = admin();
  const { data, error } = await a.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const id = data.user.id;
  await a.from("profiles").update({ is_seed: !!opts.seed, is_demo: !!opts.demo, nama_panggilan: email.slice(2, 8) }).eq("id", id);
  if (opts.tags?.length) {
    await a.from("profile_tags").insert(opts.tags.map((tag_key) => ({ profile_id: id, tag_key })));
  }
  const db = createClient(url(), process.env.SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const signIn = await db.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id, db };
}

let courseCache: Record<string, string> | undefined;
export async function course(kode: string) {
  if (!courseCache) {
    const { data } = await admin().from("courses").select("id,kode");
    courseCache = Object.fromEntries((data ?? []).map((c) => [c.kode, c.id]));
  }
  return courseCache![kode]!;
}

export async function task(kode: string, judul: string) {
  const { data } = await admin().from("tasks").select("id").eq("course_id", await course(kode)).eq("judul", judul).single();
  return data!.id as string;
}

/** Time helper: tomorrow at HH:MM (local machine offset doesn't matter, only relative overlap). */
export function at(hour: number, minute = 0, dayOffset = 1) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + dayOffset);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

export async function makePlan(
  user: TestUser,
  p: { kode?: string; task?: string | null; mulai: string; selesai: string; mode?: "online" | "offline" | "bebas"; lokasi?: string },
) {
  const course_id = await course(p.kode ?? "KALK1");
  const { data, error } = await user.db
    .from("plans")
    .insert({
      owner_id: user.id,
      course_id,
      task_id: p.task ?? null,
      mulai: p.mulai,
      selesai: p.selesai,
      mode: p.mode ?? "bebas",
      catatan_lokasi: p.lokasi ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function deck(user: TestUser) {
  const { data, error } = await user.db.rpc("deck_for", { p_limit: 5000 });
  if (error) throw error;
  return data as Array<Record<string, unknown> & { kind: string; target_plan_id: string | null; target_session_id: string | null; my_plan_id: string; owner_id: string; irisan_menit: number; tugas_sama: boolean }>;
}

export async function swipe(user: TestUser, myPlan: string, arah: "kiri" | "kanan", target: { plan?: string; session?: string }) {
  const { data, error } = await user.db.rpc("swipe", {
    p_my_plan: myPlan,
    p_arah: arah,
    p_target_plan: target.plan ?? null,
    p_target_session: target.session ?? null,
  });
  if (error) throw error;
  return data as { result: string; session_id?: string };
}

/** Creates an open group Sesi hosted by `host` via a match, then opens it. */
export async function openGroupSession(host: TestUser, partner: TestUser, mulai: string, selesai: string, kode = "KALK1") {
  const hp = await makePlan(host, { kode, mulai, selesai });
  const pp = await makePlan(partner, { kode, mulai, selesai });
  await swipe(partner, pp, "kanan", { plan: hp });
  const r = await swipe(host, hp, "kanan", { plan: pp });
  const { error } = await host.db.from("sessions").update({ terbuka_grup: true }).eq("id", r.session_id!);
  if (error) throw error;
  return r.session_id!;
}
