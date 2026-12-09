/**
 * `npm run seed`: fills the database with fictional students so the demo is never empty (PRD §9).
 * Safe to re-run: it deletes previous seed users first. All dates are relative to today (WIB).
 *
 * Uses SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY when set, otherwise the local stack.
 */
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { fakerID_ID as faker } from "@faker-js/faker";
import "dotenv/config";

type Mode = "online" | "offline" | "bebas";

function env() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY };
  }
  const raw = execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const s = JSON.parse(raw.slice(raw.indexOf("{")));
  return { url: s.API_URL as string, key: (s.SERVICE_ROLE_KEY ?? s.SECRET_KEY) as string };
}

const { url, key } = env();
const db = createClient(url, key, { auth: { persistSession: false } });
faker.seed(2026);

const WIB = 7 * 60;
const today = new Date(Date.now() + WIB * 60_000).toISOString().slice(0, 10);
function wib(dayOffset: number, hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const [y, mo, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d + dayOffset, h, m - WIB)).toISOString();
}

// Hanya tempat fisik: lokasi dipakai untuk Rencana/Sesi offline, jadi "Discord" tidak masuk sini.
const LOKASI = ["Perpus Fasilkom lt. 2", "Kantin Fasilkom", "Perpusat UI lt. 3", "Selasar Gedung A", "Co-working Balairung"];
const SLOTS: Array<[string, string]> = [["08:00", "11:00"], ["09:00", "12:00"], ["13:00", "16:00"], ["14:00", "18:00"], ["16:00", "19:00"], ["19:00", "22:00"], ["20:00", "23:00"]];
const BIO = [
  "Anak kos deket kampus, suka nugas pagi.",
  "Kalau buntu suka nanya, kalau ngerti suka ngejelasin.",
  "Pomodoro garis keras 🍅",
  "Night owl. Kopi > tidur.",
  "Lagi ngejar IP, butuh temen biar nggak mager.",
  "Suka nyatet rapi, boleh pinjem catetan.",
];

async function main() {
  // 1. Wipe old seed users (cascades to their Rencana, swipes, members, messages)
  const { data: old } = await db.from("profiles").select("id").eq("is_seed", true);
  const oldIds = (old ?? []).map((p) => p.id);
  if (oldIds.length) {
    const { data: oldSessions } = await db.from("session_members").select("session_id").in("profile_id", oldIds);
    const sids = [...new Set((oldSessions ?? []).map((s) => s.session_id))];
    for (let i = 0; i < sids.length; i += 100) await db.from("sessions").delete().in("id", sids.slice(i, i + 100));
  }
  for (const id of oldIds) await db.auth.admin.deleteUser(id);

  const { data: courses } = await db.from("courses").select("id,kode");
  const { data: tasks } = await db.from("tasks").select("id,course_id,judul,deadline");
  const { data: tags } = await db.from("style_tags").select("key");
  const { data: anchors } = await db.from("demo_anchors").select("*");
  if (!courses?.length || !tasks || !tags || !anchors) throw new Error("Data referensi kosong. Jalankan `npx supabase db reset` dulu.");

  // Only tasks still open on that day: a Rencana for a tugas after its SCELE deadline makes no sense.
  const openTasks = (courseId: string, dayOffset: number) => {
    const ymd = wib(dayOffset, "12:00").slice(0, 10);
    return tasks.filter((t) => t.course_id === courseId && (!t.deadline || String(t.deadline).slice(0, 10) >= ymd));
  };

  // 2. ~40 students
  const users: Array<{ id: string; mode: Mode }> = [];
  for (let i = 0; i < 40; i++) {
    const first = faker.person.firstName();
    const email = `seed-${i}@studybuddy.local`;
    const { data, error } = await db.auth.admin.createUser({ email, password: crypto.randomUUID(), email_confirm: true, user_metadata: { full_name: first } });
    if (error) throw error;
    const mode = faker.helpers.arrayElement<Mode>(["online", "offline", "bebas"]);
    await db.from("profiles").update({
      nama_panggilan: first,
      angkatan: faker.helpers.arrayElement([2024, 2025, 2026, 2026, 2026]),
      avatar_key: `seed-${i}`,
      bio: faker.helpers.arrayElement(BIO),
      mode,
      is_seed: true,
      onboarded_at: new Date().toISOString(),
    }).eq("id", data.user.id);
    const myCourses = faker.helpers.arrayElements(courses, { min: 3, max: 5 });
    await db.from("profile_courses").insert(myCourses.map((c) => ({ profile_id: data.user.id, course_id: c.id })));
    const myTags = faker.helpers.arrayElements(tags, { min: 1, max: 3 });
    await db.from("profile_tags").insert(myTags.map((t) => ({ profile_id: data.user.id, tag_key: t.key })));
    users.push({ id: data.user.id, mode });
  }

  // 3. Crowd on every demo anchor: 8 Rencana that overlap it, 4 of them on the same tugas
  const plans: Array<Record<string, unknown>> = [];
  let u = 0;
  for (const a of anchors) {
    for (let k = 0; k < 8; k++) {
      const shiftStart = faker.helpers.arrayElement(["-1:00", "0:00", "+0:30", "+1:00"]);
      const [sh, sm] = shiftStart.replace("+", "").split(":").map(Number);
      const startMin = toMin(a.jam_mulai) + (shiftStart.startsWith("-") ? -60 : sh * 60 + (sm || 0));
      const endMin = toMin(a.jam_selesai) + faker.helpers.arrayElement([-30, 0, 30, 60]);
      const owner = users[u++ % users.length];
      plans.push({
        owner_id: owner.id,
        course_id: a.course_id,
        task_id: k < 4 ? a.task_id : null,
        mulai: wib(a.day_offset, fromMin(startMin)),
        selesai: wib(a.day_offset, fromMin(endMin)),
        mode: k < 5 ? a.mode : owner.mode,
        catatan_lokasi: a.mode === "offline" ? a.catatan_lokasi : null,
      });
    }
  }

  // 4. Scatter Rencana over the next 14 days, morning/afternoon/evening
  for (let i = 0; i < 90; i++) {
    const owner = users[i % users.length];
    const c = faker.helpers.arrayElement(courses);
    const day = faker.number.int({ min: 0, max: 13 });
    const courseTasks = openTasks(c.id, day);
    const [s, e] = faker.helpers.arrayElement(SLOTS);
    plans.push({
      owner_id: owner.id,
      course_id: c.id,
      task_id: courseTasks.length && faker.datatype.boolean(0.7) ? faker.helpers.arrayElement(courseTasks).id : null,
      mulai: wib(day, s),
      selesai: wib(day, e),
      mode: owner.mode,
      catatan_lokasi: owner.mode === "online" ? null : faker.helpers.arrayElement(LOKASI),
    });
  }
  const rows = plans;
  const { error: pe } = await db.from("plans").insert(rows);
  if (pe) throw pe;

  // 5. ~8 open group Sesi with 2–4 members
  for (let g = 0; g < 8; g++) {
    const c = g < 2 ? courses.find((x) => x.id === anchors[g % anchors.length].course_id)! : faker.helpers.arrayElement(courses);
    const anchor = g < 2 ? anchors[g % anchors.length] : null;
    const day = anchor ? anchor.day_offset : faker.number.int({ min: 1, max: 10 });
    const [s, e] = anchor ? [anchor.jam_mulai.slice(0, 5), anchor.jam_selesai.slice(0, 5)] : faker.helpers.arrayElement(SLOTS);
    const mode = faker.helpers.arrayElement<Mode>(["online", "offline"]);
    const { data: sess, error } = await db.from("sessions").insert({
      course_id: c.id,
      task_id: anchor?.task_id ?? (openTasks(c.id, day).length ? faker.helpers.arrayElement(openTasks(c.id, day)).id : null),
      mulai: wib(day, s),
      selesai: wib(day, e),
      mode,
      lokasi: mode === "offline" ? faker.helpers.arrayElement(LOKASI) : null,
      link_meet: mode === "online" ? "https://meet.google.com/xyz-demo-seed" : null,
      terbuka_grup: true,
    }).select("id").single();
    if (error) throw error;
    const members = faker.helpers.arrayElements(users, faker.number.int({ min: 2, max: 4 }));
    const { error: me } = await db.from("session_members").insert(members.map((m, i) => ({ session_id: sess.id, profile_id: m.id, peran: i === 0 ? "host" : "anggota" })));
    if (me) throw me;
    // Every row needs the same keys: supabase-js fills missing ones with null, which breaks NOT NULL columns.
    const { error: msgErr } = await db.from("messages").insert([
      { session_id: sess.id, sender_id: null, isi: "Sesi dibuka buat grup", jenis: "sistem" },
      { session_id: sess.id, sender_id: members[0].id, isi: "Yuk yang mau gabung, masih ada tempat!", jenis: "teks" },
    ]);
    if (msgErr) throw msgErr;
  }

  console.log(`Seed selesai: ${users.length} mahasiswa, ${rows.length} Rencana, 8 Sesi grup.`);
}

function toMin(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function fromMin(m: number) {
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
