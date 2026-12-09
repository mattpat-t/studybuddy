export type Mode = "online" | "offline" | "bebas";

export type Course = { id: string; kode: string; nama: string; singkatan: string; warna_stiker: string };
export type Task = { id: string; course_id: string; judul: string; jenis: string; singkatan: string | null; deadline: string | null };
export type StyleTag = { key: string; label: string };
export type KudosSticker = { key: string; label: string };

/** One row from public.deck_for() */
export type DeckCard = {
  kind: "orang" | "grup";
  my_plan_id: string;
  target_plan_id: string | null;
  target_session_id: string | null;
  owner_id: string;
  nama_panggilan: string;
  angkatan: number | null;
  avatar_key: string | null;
  avatar_url: string | null;
  bio: string | null;
  course_id: string;
  task_id: string | null;
  task_judul: string | null;
  mulai: string;
  selesai: string;
  mode: Mode;
  catatan_lokasi: string | null;
  irisan_menit: number;
  tugas_sama: boolean;
  mode_sama: boolean;
  gaya_sama: number;
  jumlah_anggota: number | null;
  tags: string[];
  /** Diisi mesin pencocokan Python (api/_matching.py): skor 0–100 dan kalimat alasan cocok. */
  skor?: number;
  alasan?: string;
};

export type SwipeResult = { result: "lewat" | "ajakan" | "match" | "gabung" | "penuh" | "tutup"; session_id?: string; with?: string };

export const MODE_LABEL: Record<Mode, string> = { online: "Online", offline: "Offline", bebas: "Bebas" };
