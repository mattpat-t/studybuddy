"""Tes validasi Rencana (api/_rencana.py): aturan yang sama dengan form di browser."""

import sys
from datetime import datetime, timezone
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "api"))

from _rencana import PESAN, RencanaTidakValid, hari_ini_wib, validasi_rencana, wib_ke_utc  # noqa: E402

COURSE = "11111111-1111-1111-1111-111111111111"
COURSE_LAIN = "22222222-2222-2222-2222-222222222222"
TASK = {"id": "33333333-3333-3333-3333-333333333333", "course_id": COURSE, "deadline": "2026-12-12"}

# Rabu 9 Des 2026, 10.00 WIB
NOW = datetime(2026, 12, 9, 3, 0, tzinfo=timezone.utc)


def isian(**ubah):
    dasar = {
        "course_id": COURSE,
        "task": TASK["id"],
        "tanggal": "2026-12-10",
        "jam": [13 * 60, 16 * 60],
        "mode": "offline",
        "lokasi": "  Perpus Fasilkom lt. 2 ",
    }
    dasar.update(ubah)
    return dasar


def cek(data, task=TASK):
    return validasi_rencana(data, now=NOW, courses={COURSE, COURSE_LAIN}, task=task)


def errors_dari(data, task=TASK):
    with pytest.raises(RencanaTidakValid) as e:
        cek(data, task)
    return e.value.errors


def test_waktu_wib_jadi_utc():
    assert wib_ke_utc(datetime(2026, 12, 10).date(), 13 * 60).isoformat() == "2026-12-10T06:00:00+00:00"
    # 24.00 WIB = tengah malam hari berikutnya
    assert wib_ke_utc(datetime(2026, 12, 10).date(), 24 * 60).isoformat() == "2026-12-10T17:00:00+00:00"


def test_hari_ini_mengikuti_wib():
    # 23.30 UTC tanggal 9 = 06.30 WIB tanggal 10
    assert hari_ini_wib(datetime(2026, 12, 9, 23, 30, tzinfo=timezone.utc)).isoformat() == "2026-12-10"


def test_isian_valid_jadi_baris_plans():
    baris = cek(isian())
    assert baris == {
        "course_id": COURSE,
        "task_id": TASK["id"],
        "mulai": "2026-12-10T06:00:00+00:00",
        "selesai": "2026-12-10T09:00:00+00:00",
        "mode": "offline",
        "catatan_lokasi": "Perpus Fasilkom lt. 2",
    }


def test_belajar_umum_tanpa_tugas():
    baris = cek(isian(task="umum"), task=None)
    assert baris["task_id"] is None


def test_mode_online_tidak_menyimpan_lokasi():
    assert cek(isian(mode="online"))["catatan_lokasi"] is None


def test_lokasi_kosong_jadi_null():
    assert cek(isian(lokasi="   "))["catatan_lokasi"] is None


def test_matkul_wajib_dan_harus_ada():
    assert errors_dari(isian(course_id=""))["course_id"] == PESAN["course_id"]
    assert errors_dari(isian(course_id="44444444-4444-4444-4444-444444444444"))["course_id"] == PESAN["course_tidak_ada"]


def test_tugas_wajib_dipilih():
    assert errors_dari(isian(task=""))["task"] == PESAN["task"]
    # id tugas dikirim tapi tidak ditemukan di database
    assert errors_dari(isian(), task=None)["task"] == PESAN["task"]


def test_tugas_harus_dari_matkul_yang_dipilih():
    assert errors_dari(isian(course_id=COURSE_LAIN))["task"] == PESAN["task_salah_matkul"]


def test_tugas_tidak_bisa_dipilih_setelah_deadline():
    assert errors_dari(isian(tanggal="2026-12-13"))["task"] == PESAN["task_lewat"]
    # tepat di hari deadline masih boleh
    assert cek(isian(tanggal="2026-12-12"))["task_id"] == TASK["id"]


def test_tanggal_harus_dalam_14_hari():
    assert errors_dari(isian(tanggal="2026-12-08"))["tanggal"] == PESAN["tanggal_jauh"]
    assert errors_dari(isian(tanggal="2026-12-23", task="umum"), task=None)["tanggal"] == PESAN["tanggal_jauh"]
    assert cek(isian(tanggal="2026-12-22", task="umum"), task=None)["mulai"].startswith("2026-12-22")
    assert errors_dari(isian(tanggal="10-12-2026"))["tanggal"] == PESAN["tanggal"]
    assert errors_dari(isian(tanggal="2026-02-30"))["tanggal"] == PESAN["tanggal"]


@pytest.mark.parametrize(
    "jam",
    [[16 * 60, 13 * 60], [5 * 60, 8 * 60], [13 * 60, 25 * 60], [13 * 60 + 15, 16 * 60], ["13", 16 * 60], [780], [True, 960]],
)
def test_jam_di_luar_aturan_slider(jam):
    assert errors_dari(isian(jam=jam))["jam"] == PESAN["jam"]


def test_durasi_minimal_satu_jam():
    assert errors_dari(isian(jam=[13 * 60, 13 * 60 + 30]))["jam"] == PESAN["jam_pendek"]


def test_jam_selesai_tidak_boleh_sudah_lewat():
    # hari ini 10.00 WIB: selesai 10.30 terlalu mepet, selesai 11.00 masih boleh
    assert errors_dari(isian(tanggal="2026-12-09", jam=[8 * 60, 10 * 60 + 30]))["jam"] == PESAN["jam_lewat"]
    assert cek(isian(tanggal="2026-12-09", jam=[9 * 60, 11 * 60]))["selesai"] == "2026-12-09T04:00:00+00:00"


def test_mode_dan_lokasi():
    assert errors_dari(isian(mode="hybrid"))["mode"] == PESAN["mode"]
    assert errors_dari(isian(lokasi="x" * 81))["lokasi"] == PESAN["lokasi"]
    assert cek(isian(lokasi="x" * 80))["catatan_lokasi"] == "x" * 80


def test_semua_kesalahan_dilaporkan_sekaligus():
    errors = errors_dari({"course_id": "", "task": "", "tanggal": "", "jam": None, "mode": None, "lokasi": None}, task=None)
    assert set(errors) == {"course_id", "task", "tanggal", "jam", "mode"}


def test_cek_dasar_tanpa_database():
    from _rencana import cek_isian_dasar

    # kotak kosong langsung ketahuan
    assert set(cek_isian_dasar({"course_id": "", "task": "", "tanggal": "2026-12-10", "jam": [780, 960], "mode": "bebas"}, now=NOW)) == {"course_id", "task"}
    # isian lengkap lolos cek dasar (keberadaan matkul/tugas dicek terpisah)
    assert cek_isian_dasar(isian(), now=NOW) == {}
    assert cek_isian_dasar(isian(task="umum"), now=NOW) == {}
