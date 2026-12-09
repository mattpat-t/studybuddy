"""`npm run seed`: isi database dengan mahasiswa fiktif supaya demo tidak pernah kosong (PRD §9).

Aman dijalankan ulang: akun seed lama dihapus dulu. Semua tanggal relatif terhadap hari ini (WIB).

Memakai SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY dari file .env kalau ada, kalau tidak
memakai Supabase lokal (`npx supabase status`). Hanya butuh Python standar, tanpa paket tambahan.

Bagian yang membuat data (mahasiswa, Rencana, Sesi grup) berupa fungsi murni dengan
`random.Random(2026)`, jadi hasilnya selalu sama dan bisa diuji di tests/py/test_seed.py.
"""

from __future__ import annotations

import json
import os
import random
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterable, Sequence

WIB = timezone(timedelta(hours=7))
MODE = ("online", "offline", "bebas")

JUMLAH_MAHASISWA = 40
RENCANA_PER_ANCHOR = 8  # 4 di antaranya tugas yang sama dengan anchor
RENCANA_ACAK = 90
JUMLAH_SESI_GRUP = 8

# Hanya tempat fisik: lokasi dipakai untuk Rencana/Sesi offline, jadi "Discord" tidak masuk sini.
LOKASI = ["Perpus Fasilkom lt. 2", "Kantin Fasilkom", "Perpusat UI lt. 3", "Selasar Gedung A", "Co-working Balairung"]
SLOTS = [("08:00", "11:00"), ("09:00", "12:00"), ("13:00", "16:00"), ("14:00", "18:00"), ("16:00", "19:00"), ("19:00", "22:00"), ("20:00", "23:00")]
BIO = [
    "Anak kos deket kampus, suka nugas pagi.",
    "Kalau buntu suka nanya, kalau ngerti suka ngejelasin.",
    "Pomodoro garis keras 🍅",
    "Night owl. Kopi > tidur.",
    "Lagi ngejar IP, butuh temen biar nggak mager.",
    "Suka nyatet rapi, boleh pinjem catetan.",
]
NAMA = [
    "Adit", "Ayu", "Bagas", "Bima", "Bunga", "Cahya", "Citra", "Dafa", "Dewi", "Dimas", "Dinda", "Eka",
    "Fajar", "Farhan", "Fitri", "Gilang", "Hana", "Ilham", "Indah", "Intan", "Jihan", "Kevin", "Laras", "Lutfi",
    "Maya", "Nadia", "Naufal", "Nisa", "Putri", "Raka", "Rara", "Reza", "Rizky", "Salsa", "Sinta", "Tegar",
    "Tiara", "Vino", "Wulan", "Yoga", "Zahra", "Zaki",
]
ANGKATAN = [2024, 2025, 2026, 2026, 2026]  # lebih banyak angkatan 2026


# ---------------------------------------------------------------------------- waktu


def hari_ini_wib(now: datetime | None = None) -> datetime:
    """Tengah malam hari ini menurut WIB."""
    lokal = (now or datetime.now(timezone.utc)).astimezone(WIB)
    return lokal.replace(hour=0, minute=0, second=0, microsecond=0)


def ke_menit(hhmm: str) -> int:
    """"13:30" atau "13:30:00" -> 810."""
    jam, menit = hhmm.split(":")[:2]
    return int(jam) * 60 + int(menit)


def dari_menit(menit: int) -> str:
    return f"{menit // 60:02}:{menit % 60:02}"


def wib(hari_ini: datetime, selisih_hari: int, hhmm: str) -> str:
    """Waktu UTC (ISO) untuk jam WIB tertentu, `selisih_hari` dari hari ini."""
    waktu = hari_ini + timedelta(days=selisih_hari, minutes=ke_menit(hhmm))
    return waktu.astimezone(timezone.utc).isoformat()


# ---------------------------------------------------------------------------- data (murni)


@dataclass
class Mahasiswa:
    indeks: int
    nama: str
    mode: str
    angkatan: int
    bio: str
    courses: list[str]
    tags: list[str]
    id: str | None = None  # diisi setelah akun dibuat

    @property
    def email(self) -> str:
        return f"seed-{self.indeks}@studybuddy.local"


def buat_mahasiswa(rng: random.Random, courses: Sequence[dict], tags: Sequence[dict], jumlah: int = JUMLAH_MAHASISWA) -> list[Mahasiswa]:
    """Profil fiktif: tiap mahasiswa ikut 3–5 matkul dan punya 1–3 stiker gaya belajar."""
    hasil = []
    for i in range(jumlah):
        hasil.append(
            Mahasiswa(
                indeks=i,
                nama=rng.choice(NAMA),
                mode=rng.choice(MODE),
                angkatan=rng.choice(ANGKATAN),
                bio=rng.choice(BIO),
                courses=[c["id"] for c in rng.sample(list(courses), min(len(courses), rng.randint(3, 5)))],
                tags=[t["key"] for t in rng.sample(list(tags), min(len(tags), rng.randint(1, 3)))],
            )
        )
    return hasil


def tugas_terbuka(tasks: Iterable[dict], course_id: str, hari_ini: datetime, selisih_hari: int) -> list[dict]:
    """Tugas yang deadline SCELE-nya belum lewat di hari itu: Rencana untuk tugas yang lewat tidak masuk akal."""
    ymd = (hari_ini + timedelta(days=selisih_hari)).date().isoformat()
    return [t for t in tasks if t["course_id"] == course_id and (not t.get("deadline") or str(t["deadline"])[:10] >= ymd)]


def rencana_di_anchor(rng: random.Random, anchors: Sequence[dict], users: Sequence[Mahasiswa], hari_ini: datetime) -> list[dict]:
    """Keramaian di setiap anchor demo: Rencana yang beririsan dengannya, setengahnya tugas yang sama."""
    plans = []
    u = 0
    for a in anchors:
        for k in range(RENCANA_PER_ANCHOR):
            geser_mulai = rng.choice([-60, 0, 30, 60])
            geser_selesai = rng.choice([-30, 0, 30, 60])
            owner = users[u % len(users)]
            u += 1
            plans.append(
                {
                    "owner_id": owner.id,
                    "course_id": a["course_id"],
                    "task_id": a.get("task_id") if k < RENCANA_PER_ANCHOR // 2 else None,
                    "mulai": wib(hari_ini, a["day_offset"], dari_menit(ke_menit(a["jam_mulai"]) + geser_mulai)),
                    "selesai": wib(hari_ini, a["day_offset"], dari_menit(ke_menit(a["jam_selesai"]) + geser_selesai)),
                    "mode": a["mode"] if k < 5 else owner.mode,
                    "catatan_lokasi": a.get("catatan_lokasi") if a["mode"] == "offline" else None,
                }
            )
    return plans


def rencana_acak(rng: random.Random, courses: Sequence[dict], tasks: Sequence[dict], users: Sequence[Mahasiswa], hari_ini: datetime,
                 jumlah: int = RENCANA_ACAK) -> list[dict]:
    """Rencana tersebar di 14 hari ke depan, pagi/siang/malam."""
    plans = []
    for i in range(jumlah):
        owner = users[i % len(users)]
        c = rng.choice(list(courses))
        hari = rng.randint(0, 13)
        terbuka = tugas_terbuka(tasks, c["id"], hari_ini, hari)
        mulai, selesai = rng.choice(SLOTS)
        pakai_tugas = bool(terbuka) and rng.random() < 0.7
        plans.append(
            {
                "owner_id": owner.id,
                "course_id": c["id"],
                "task_id": rng.choice(terbuka)["id"] if pakai_tugas else None,
                "mulai": wib(hari_ini, hari, mulai),
                "selesai": wib(hari_ini, hari, selesai),
                "mode": owner.mode,
                "catatan_lokasi": None if owner.mode == "online" else rng.choice(LOKASI),
            }
        )
    return plans


def sesi_grup(rng: random.Random, courses: Sequence[dict], tasks: Sequence[dict], anchors: Sequence[dict], users: Sequence[Mahasiswa],
              hari_ini: datetime, jumlah: int = JUMLAH_SESI_GRUP) -> list[dict]:
    """Sesi grup terbuka berisi 2–4 anggota; dua yang pertama menempel di anchor demo."""
    hasil = []
    for g in range(jumlah):
        anchor = anchors[g % len(anchors)] if g < 2 and anchors else None
        if anchor:
            c = next(x for x in courses if x["id"] == anchor["course_id"])
            hari = anchor["day_offset"]
            mulai, selesai = anchor["jam_mulai"][:5], anchor["jam_selesai"][:5]
        else:
            c = rng.choice(list(courses))
            hari = rng.randint(1, 10)
            mulai, selesai = rng.choice(SLOTS)
        mode = rng.choice(("online", "offline"))
        terbuka = tugas_terbuka(tasks, c["id"], hari_ini, hari)
        task_id = anchor.get("task_id") if anchor and anchor.get("task_id") else (rng.choice(terbuka)["id"] if terbuka else None)
        anggota = rng.sample(list(users), rng.randint(2, 4))
        hasil.append(
            {
                "sesi": {
                    "course_id": c["id"],
                    "task_id": task_id,
                    "mulai": wib(hari_ini, hari, mulai),
                    "selesai": wib(hari_ini, hari, selesai),
                    "mode": mode,
                    "lokasi": rng.choice(LOKASI) if mode == "offline" else None,
                    "link_meet": "https://meet.google.com/xyz-demo-seed" if mode == "online" else None,
                    "terbuka_grup": True,
                },
                "anggota": [{"profile_id": m.id, "peran": "host" if i == 0 else "anggota"} for i, m in enumerate(anggota)],
                "host_id": anggota[0].id,
            }
        )
    return hasil


# ---------------------------------------------------------------------------- Supabase (admin)


class Admin:
    """Klien REST Supabase dengan service role key (hanya untuk seed, jangan dipakai di aplikasi)."""

    def __init__(self, url: str, key: str):
        self.url = url.rstrip("/")
        self.key = key

    def _req(self, method: str, path: str, body: Any = None, prefer: str | None = None) -> Any:
        headers = {"apikey": self.key, "Authorization": f"Bearer {self.key}", "Content-Type": "application/json"}
        if prefer:
            headers["Prefer"] = prefer
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(f"{self.url}{path}", data=data, method=method, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                raw = res.read()
                return json.loads(raw) if raw else None
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"{method} {path} gagal ({e.code}): {e.read().decode(errors='replace')[:300]}") from e

    def select(self, table: str, **query: str) -> list[dict]:
        return self._req("GET", f"/rest/v1/{table}?{urllib.parse.urlencode(query)}") or []

    def insert(self, table: str, rows: list[dict] | dict, returning: str | None = None) -> Any:
        q = f"?select={returning}" if returning else ""
        return self._req("POST", f"/rest/v1/{table}{q}", rows, "return=representation" if returning else "return=minimal")

    def update(self, table: str, values: dict, **query: str) -> None:
        self._req("PATCH", f"/rest/v1/{table}?{urllib.parse.urlencode(query)}", values, "return=minimal")

    def delete(self, table: str, **query: str) -> None:
        self._req("DELETE", f"/rest/v1/{table}?{urllib.parse.urlencode(query)}")

    def create_user(self, email: str, nama: str) -> str:
        user = self._req(
            "POST",
            "/auth/v1/admin/users",
            {"email": email, "password": str(uuid.uuid4()), "email_confirm": True, "user_metadata": {"full_name": nama}},
        )
        return user["id"]

    def delete_user(self, user_id: str) -> None:
        self._req("DELETE", f"/auth/v1/admin/users/{user_id}")


def baca_env(path: Path) -> dict[str, str]:
    """Pembaca .env sederhana (KEY=VALUE, abaikan komentar dan tanda kutip)."""
    hasil: dict[str, str] = {}
    if not path.exists():
        return hasil
    for baris in path.read_text(encoding="utf-8").splitlines():
        baris = baris.strip()
        if not baris or baris.startswith("#") or "=" not in baris:
            continue
        k, v = baris.split("=", 1)
        hasil[k.strip()] = v.strip().strip('"').strip("'")
    return hasil


def koneksi() -> Admin:
    env = {**baca_env(Path(".env")), **os.environ}
    if env.get("SUPABASE_URL") and env.get("SUPABASE_SERVICE_ROLE_KEY"):
        return Admin(env["SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"])
    try:
        raw = subprocess.run("npx supabase status -o json", shell=True, capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError as e:
        raise SystemExit("Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env, atau jalankan `npx supabase start` dulu.") from e
    s = json.loads(raw[raw.index("{"):])
    return Admin(s["API_URL"], s.get("SERVICE_ROLE_KEY") or s["SECRET_KEY"])


def potong(items: Sequence[Any], ukuran: int) -> Iterable[Sequence[Any]]:
    for i in range(0, len(items), ukuran):
        yield items[i:i + ukuran]


# ---------------------------------------------------------------------------- jalankan


def main() -> None:
    db = koneksi()
    rng = random.Random(2026)
    hari_ini = hari_ini_wib()

    # 1. Hapus akun seed lama (ikut terhapus: Rencana, swipe, anggota, pesan)
    lama = [p["id"] for p in db.select("profiles", select="id", is_seed="eq.true")]
    if lama:
        sids = sorted({m["session_id"] for ids in potong(lama, 100)
                       for m in db.select("session_members", select="session_id", profile_id=f"in.({','.join(ids)})")})
        for ids in potong(sids, 100):
            db.delete("sessions", id=f"in.({','.join(ids)})")
    for user_id in lama:
        db.delete_user(user_id)

    courses = db.select("courses", select="id,kode")
    tasks = db.select("tasks", select="id,course_id,judul,deadline")
    tags = db.select("style_tags", select="key")
    anchors = db.select("demo_anchors", select="*")
    if not courses or not tags or not anchors:
        raise SystemExit("Data referensi kosong. Jalankan `npx supabase db reset` dulu.")

    # 2. Mahasiswa fiktif
    users = buat_mahasiswa(rng, courses, tags)
    sekarang = datetime.now(timezone.utc).isoformat()
    for m in users:
        m.id = db.create_user(m.email, m.nama)
        db.update(
            "profiles",
            {"nama_panggilan": m.nama, "angkatan": m.angkatan, "avatar_key": f"seed-{m.indeks}", "bio": m.bio,
             "mode": m.mode, "is_seed": True, "onboarded_at": sekarang},
            id=f"eq.{m.id}",
        )
        db.insert("profile_courses", [{"profile_id": m.id, "course_id": c} for c in m.courses])
        db.insert("profile_tags", [{"profile_id": m.id, "tag_key": t} for t in m.tags])

    # 3–4. Rencana di sekitar anchor demo + tersebar 14 hari
    plans = rencana_di_anchor(rng, anchors, users, hari_ini) + rencana_acak(rng, courses, tasks, users, hari_ini)
    db.insert("plans", plans)

    # 5. Sesi grup terbuka
    grup = sesi_grup(rng, courses, tasks, anchors, users, hari_ini)
    for g in grup:
        sesi_id = db.insert("sessions", g["sesi"], returning="id")[0]["id"]
        db.insert("session_members", [{"session_id": sesi_id, **a} for a in g["anggota"]])
        db.insert("messages", [
            {"session_id": sesi_id, "sender_id": None, "isi": "Sesi dibuka buat grup", "jenis": "sistem"},
            {"session_id": sesi_id, "sender_id": g["host_id"], "isi": "Yuk yang mau gabung, masih ada tempat!", "jenis": "teks"},
        ])

    print(f"Seed selesai: {len(users)} mahasiswa, {len(plans)} Rencana, {len(grup)} Sesi grup.")


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as e:
        print(e, file=sys.stderr)
        sys.exit(1)
