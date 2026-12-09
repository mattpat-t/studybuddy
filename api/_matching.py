"""Mesin pencocokan StudyBuddy (Python).

Database (fungsi Postgres ``deck_for``) hanya menyaring kandidat yang *boleh* tampil:
matkul sama, irisan waktu >= 60 menit, belum di-swipe, tidak saling blokir, dan
pemisahan data demo. Semua aturan keamanan itu tetap di database (RLS + security definer).

Modul ini mengerjakan bagian "mencocokkan": menghitung skor kecocokan, mengurutkan
kartu, dan menulis alasan cocok yang tampil di kartu. Fungsi di sini murni (tanpa I/O)
supaya mudah diuji dengan pytest.
"""

from __future__ import annotations

from typing import Any, Iterable, Mapping

# Bobot skor kecocokan (total 100). Urutan kartu tetap mengikuti prioritas di GLOSSARY/PRD:
# tugas sama > irisan terlama > mode sama > gaya belajar mirip; skor dipakai untuk menjelaskan
# seberapa cocok sebuah kartu, bukan untuk mengubah prioritas itu.
BOBOT_TUGAS = 40
BOBOT_IRISAN = 35
BOBOT_MODE = 15
BOBOT_GAYA = 10

IRISAN_PENUH_MENIT = 240  # irisan >= 4 jam dapat poin irisan penuh
GAYA_PENUH = 3  # 3 stiker gaya belajar yang sama dapat poin gaya penuh

Card = dict[str, Any]


def durasi_bareng(menit: int) -> str:
    """"bareng 3 jam" / "bareng 1,5 jam" / "bareng 45 menit" (sama dengan src/lib/time.ts)."""
    if menit < 60:
        return f"bareng {menit} menit"
    jam = menit / 60
    teks = str(int(jam)) if jam.is_integer() else f"{jam:.1f}".replace(".", ",")
    return f"bareng {teks} jam"


def alasan_cocok(card: Mapping[str, Any], singkatan: str | None = None) -> str:
    """Kalimat alasan cocok di kartu, misalnya "sama-sama UAS · bareng 4 jam · gaya belajar mirip"."""
    bagian: list[str] = []
    if card.get("tugas_sama") and card.get("task_judul"):
        bagian.append(f"sama-sama {singkatan or card['task_judul']}")
    elif card.get("tugas_sama"):
        bagian.append("sama-sama belajar umum")
    bagian.append(durasi_bareng(int(card.get("irisan_menit") or 0)))
    if (card.get("gaya_sama") or 0) > 0:
        bagian.append("gaya belajar mirip")
    return " · ".join(bagian)


def skor_cocok(card: Mapping[str, Any]) -> int:
    """Skor 0–100 dari empat sinyal kecocokan."""
    irisan = min(int(card.get("irisan_menit") or 0), IRISAN_PENUH_MENIT) / IRISAN_PENUH_MENIT
    gaya = min(int(card.get("gaya_sama") or 0), GAYA_PENUH) / GAYA_PENUH
    skor = (
        BOBOT_TUGAS * bool(card.get("tugas_sama"))
        + BOBOT_IRISAN * irisan
        + BOBOT_MODE * bool(card.get("mode_sama"))
        + BOBOT_GAYA * gaya
    )
    return int(skor + 0.5)  # pembulatan biasa (round() Python membulatkan .5 ke genap)


def kunci_urutan(card: Mapping[str, Any]) -> tuple:
    """Prioritas: tugas sama, irisan terlama, mode sama, gaya belajar mirip, lalu yang mulai duluan."""
    return (
        not card.get("tugas_sama"),
        -int(card.get("irisan_menit") or 0),
        not card.get("mode_sama"),
        -int(card.get("gaya_sama") or 0),
        str(card.get("mulai") or ""),
    )


def rank_cards(candidates: Iterable[Mapping[str, Any]], singkatan_tugas: Mapping[str, str | None] | None = None,
               limit: int | None = None) -> list[Card]:
    """Urutkan kandidat dan tambahkan ``skor`` serta ``alasan`` ke setiap kartu."""
    singkatan_tugas = singkatan_tugas or {}
    hasil: list[Card] = []
    terlihat: set[tuple] = set()
    for c in candidates:
        kunci = (c.get("kind"), c.get("target_plan_id") or c.get("target_session_id"))
        if kunci in terlihat:  # satu target cukup sekali, meski cocok dengan beberapa Rencana
            continue
        terlihat.add(kunci)
        kartu = dict(c)
        kartu["skor"] = skor_cocok(c)
        kartu["alasan"] = alasan_cocok(c, singkatan_tugas.get(c.get("task_id") or ""))
        hasil.append(kartu)
    hasil.sort(key=kunci_urutan)
    return hasil[:limit] if limit else hasil
