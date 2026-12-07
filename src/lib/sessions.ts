import type { Mode } from "@/lib/types";

export type SessionMember = {
  profile_id: string;
  peran: "host" | "anggota";
  profiles: { nama_panggilan: string; avatar_key: string | null; avatar_url: string | null } | null;
};

export type SessionRow = {
  id: string;
  course_id: string;
  mulai: string;
  selesai: string;
  mode: Mode;
  lokasi: string | null;
  link_meet: string | null;
  terbuka_grup: boolean;
  status: "aktif" | "batal";
  courses: { id: string; singkatan: string; nama: string; warna_stiker: string } | null;
  tasks: { judul: string } | null;
  session_members: SessionMember[];
};

export const SESSION_SELECT =
  "id,course_id,mulai,selesai,mode,lokasi,link_meet,terbuka_grup,status,courses(id,singkatan,nama,warna_stiker),tasks(judul),session_members(profile_id,peran,profiles(nama_panggilan,avatar_key,avatar_url))";

export const KUDOS_WINDOW_MS = 7 * 24 * 3600_000;

export function sessionPhase(s: Pick<SessionRow, "selesai" | "status">, now = Date.now()) {
  if (s.status === "batal") return "batal" as const;
  return new Date(s.selesai).getTime() < now ? ("selesai" as const) : ("akan" as const);
}

export function kudosWindowOpen(s: Pick<SessionRow, "selesai" | "status">, now = Date.now()) {
  return sessionPhase(s, now) === "selesai" && now - new Date(s.selesai).getTime() < KUDOS_WINDOW_MS;
}

export function nowMs() {
  return Date.now();
}
