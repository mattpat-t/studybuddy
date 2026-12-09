"""Validasi Rencana Nugas (Python).

Form Rencana di browser mengirim isian mentah (matkul, tugas, tanggal, jam, mode, lokasi).
Modul ini memeriksa isian itu dengan aturan yang sama seperti form (PRD F4), lalu
mengubahnya menjadi satu baris tabel ``plans`` dengan waktu UTC.

Fungsi di sini murni (tanpa I/O): data matkul dan tugas dari database dikirim sebagai
argumen, jadi semua aturan bisa diuji dengan pytest tanpa Supabase.
"""

from __future__ import annotations

import re
from datetime import date, datetime, timedelta, timezone
from typing import Any, Mapping

WIB = timezone(timedelta(hours=7))

UMUM = "umum"  # pilihan "Belajar umum": Rencana tanpa tugas tertentu
MODE = ("online", "offline", "bebas")

# Batas slider jam di form (src/components/ui/time-window-slider.tsx).
JAM_MIN = 6 * 60
JAM_MAKS = 24 * 60
LANGKAH_MENIT = 30
DURASI_MIN = 60

HARI_KE_DEPAN = 14  # form hanya menawarkan hari ini sampai 13 hari ke depan
JEDA_SELESAI_MENIT = 30  # jam selesai minimal 30 menit dari sekarang
LOKASI_MAKS = 80

PESAN = {
    "course_id": "Pilih matkulnya dulu",
    "course_tidak_ada": "Matkul ini nggak ada. Muat ulang halaman lalu pilih lagi",
    "task": "Pilih tugasnya, atau Belajar umum",
    "task_salah_matkul": "Tugas ini bukan dari matkul yang dipilih",
    "task_lewat": "Deadline tugas ini sudah lewat di tanggal itu",
    "tanggal": "Pilih tanggalnya",
    "tanggal_jauh": "Pilih tanggal dalam 14 hari ke depan",
    "jam": "Jam nugasnya belum valid",
    "jam_pendek": "Durasi nugas minimal 1 jam",
    "jam_lewat": "Jam selesainya udah lewat. Geser ke jam yang belum lewat ya",
    "mode": "Pilih mode belajarnya",
    "lokasi": "Catatan lokasi maksimal 80 huruf",
}

_TANGGAL = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class RencanaTidakValid(Exception):
    """Isian form tidak lolos validasi; ``errors`` berisi pesan per kolom."""

    def __init__(self, errors: dict[str, str]):
        super().__init__("; ".join(f"{k}: {v}" for k, v in errors.items()))
        self.errors = errors


def hari_ini_wib(now: datetime) -> date:
    """Tanggal hari ini menurut jam WIB."""
    return now.astimezone(WIB).date()


def wib_ke_utc(tanggal: date, menit: int) -> datetime:
    """Tanggal WIB + menit sejak tengah malam -> waktu UTC (sama dengan wibToDate di src/lib/time.ts)."""
    lokal = datetime(tanggal.year, tanggal.month, tanggal.day, tzinfo=WIB) + timedelta(minutes=menit)
    return lokal.astimezone(timezone.utc)


def _baca_tanggal(nilai: Any) -> date | None:
    if not isinstance(nilai, str) or not _TANGGAL.match(nilai):
        return None
    try:
        return date.fromisoformat(nilai)
    except ValueError:
        return None


def _baca_jam(nilai: Any) -> tuple[int, int] | None:
    if not isinstance(nilai, (list, tuple)) or len(nilai) != 2:
        return None
    if not all(isinstance(x, int) and not isinstance(x, bool) for x in nilai):
        return None
    return int(nilai[0]), int(nilai[1])


def _tugas_terbuka(task: Mapping[str, Any], tanggal: date) -> bool:
    deadline = task.get("deadline")
    return not deadline or str(deadline)[:10] >= tanggal.isoformat()


def cek_isian_dasar(isian: Mapping[str, Any], *, now: datetime) -> dict[str, str]:
    """Pengecekan yang tidak butuh database (kotak kosong, format, jam, mode, lokasi).

    Dipakai API untuk langsung membalas tanpa menunggu Supabase, supaya form cepat
    menunjukkan kotak yang belum diisi. Matkul dan tugas dianggap ada di sini; keberadaannya
    dicek ulang oleh ``validasi_rencana``.
    """
    course_id = isian.get("course_id")
    task = isian.get("task")
    pura_pura_task = {"id": task, "course_id": course_id, "deadline": None} if isinstance(task, str) and task != UMUM else None
    try:
        validasi_rencana(isian, now=now, courses={course_id} if isinstance(course_id, str) and course_id else set(), task=pura_pura_task)
    except RencanaTidakValid as e:
        return e.errors
    return {}


def validasi_rencana(
    isian: Mapping[str, Any],
    *,
    now: datetime,
    courses: set[str],
    task: Mapping[str, Any] | None = None,
) -> dict[str, Any]:
    """Periksa isian form; kembalikan baris ``plans`` (tanpa owner_id) atau lempar RencanaTidakValid.

    ``courses``: id matkul yang ada. ``task``: baris tugas yang dipilih (id, course_id, deadline),
    atau None kalau memilih Belajar umum / tugasnya tidak ditemukan.
    """
    errors: dict[str, str] = {}

    course_id = isian.get("course_id")
    if not isinstance(course_id, str) or not course_id:
        errors["course_id"] = PESAN["course_id"]
    elif course_id not in courses:
        errors["course_id"] = PESAN["course_tidak_ada"]

    tanggal = _baca_tanggal(isian.get("tanggal"))
    hari_ini = hari_ini_wib(now)
    if tanggal is None:
        errors["tanggal"] = PESAN["tanggal"]
    elif not hari_ini <= tanggal < hari_ini + timedelta(days=HARI_KE_DEPAN):
        errors["tanggal"] = PESAN["tanggal_jauh"]

    pilihan_tugas = isian.get("task")
    task_id: str | None = None
    if not isinstance(pilihan_tugas, str) or not pilihan_tugas:
        errors["task"] = PESAN["task"]
    elif pilihan_tugas != UMUM:
        if task is None or task.get("id") != pilihan_tugas:
            errors["task"] = PESAN["task"]
        elif "course_id" not in errors and task.get("course_id") != course_id:
            errors["task"] = PESAN["task_salah_matkul"]
        elif tanggal is not None and not _tugas_terbuka(task, tanggal):
            errors["task"] = PESAN["task_lewat"]
        else:
            task_id = pilihan_tugas

    jam = _baca_jam(isian.get("jam"))
    if jam is None:
        errors["jam"] = PESAN["jam"]
    else:
        mulai_menit, selesai_menit = jam
        if not (JAM_MIN <= mulai_menit < selesai_menit <= JAM_MAKS) or any(m % LANGKAH_MENIT for m in jam):
            errors["jam"] = PESAN["jam"]
        elif selesai_menit - mulai_menit < DURASI_MIN:
            errors["jam"] = PESAN["jam_pendek"]
        elif tanggal is not None and wib_ke_utc(tanggal, selesai_menit) <= now + timedelta(minutes=JEDA_SELESAI_MENIT):
            errors["jam"] = PESAN["jam_lewat"]

    mode = isian.get("mode")
    if mode not in MODE:
        errors["mode"] = PESAN["mode"]

    lokasi = isian.get("lokasi") or ""
    if not isinstance(lokasi, str) or len(lokasi) > LOKASI_MAKS:
        errors["lokasi"] = PESAN["lokasi"]

    if errors:
        raise RencanaTidakValid(errors)

    assert tanggal is not None and jam is not None  # sudah dicek di atas
    return {
        "course_id": course_id,
        "task_id": task_id,
        "mulai": wib_ke_utc(tanggal, jam[0]).isoformat(),
        "selesai": wib_ke_utc(tanggal, jam[1]).isoformat(),
        "mode": mode,
        "catatan_lokasi": None if mode == "online" else (lokasi.strip() or None),
    }
