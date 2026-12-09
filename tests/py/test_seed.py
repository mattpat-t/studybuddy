"""Tes bagian murni dari scripts/seed.py: data demo harus masuk akal sebelum dikirim ke database."""

import random
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))

import seed  # noqa: E402

# Rabu 9 Des 2026, 10.00 WIB
NOW = datetime(2026, 12, 9, 3, 0, tzinfo=timezone.utc)
HARI_INI = seed.hari_ini_wib(NOW)

COURSES = [{"id": f"c{i}", "kode": f"K{i}"} for i in range(6)]
TAGS = [{"key": k} for k in ("pagi", "malam", "pomodoro", "diskusi", "tenang")]
TASKS = [
    {"id": "t-lewat", "course_id": "c0", "judul": "TM 1", "deadline": "2026-12-08"},
    {"id": "t-besok", "course_id": "c0", "judul": "TM 2", "deadline": "2026-12-10"},
    {"id": "t-uas", "course_id": "c0", "judul": "UAS", "deadline": None},
    {"id": "t-lain", "course_id": "c1", "judul": "Kuis", "deadline": "2026-12-20"},
]
ANCHORS = [
    {"course_id": "c0", "task_id": "t-uas", "day_offset": 1, "jam_mulai": "13:00:00", "jam_selesai": "16:00:00",
     "mode": "offline", "catatan_lokasi": "Perpus Fasilkom lt. 2"},
    {"course_id": "c1", "task_id": None, "day_offset": 2, "jam_mulai": "19:00:00", "jam_selesai": "22:00:00",
     "mode": "online", "catatan_lokasi": None},
]


def iso(s):
    return datetime.fromisoformat(s)


def users(rng=None):
    hasil = seed.buat_mahasiswa(rng or random.Random(1), COURSES, TAGS)
    for m in hasil:
        m.id = f"u{m.indeks}"
    return hasil


def overlap_menit(a, b):
    mulai = max(iso(a["mulai"]), iso(b["mulai"]))
    selesai = min(iso(a["selesai"]), iso(b["selesai"]))
    return max(0, int((selesai - mulai).total_seconds() // 60))


def test_waktu_relatif_wib():
    assert HARI_INI.isoformat() == "2026-12-09T00:00:00+07:00"
    assert seed.wib(HARI_INI, 1, "13:00") == "2026-12-10T06:00:00+00:00"
    assert seed.ke_menit("13:30:00") == 810 and seed.dari_menit(810) == "13:30"


def test_hari_ini_berganti_mengikuti_wib():
    # 18.00 UTC tanggal 9 sudah tanggal 10 di WIB
    assert seed.hari_ini_wib(datetime(2026, 12, 9, 18, 0, tzinfo=timezone.utc)).date().isoformat() == "2026-12-10"


def test_mahasiswa_lengkap_dan_konsisten():
    a, b = users(random.Random(2026)), users(random.Random(2026))
    assert [m.nama for m in a] == [m.nama for m in b]  # seed yang sama -> data yang sama
    assert len(a) == seed.JUMLAH_MAHASISWA
    assert len({m.email for m in a}) == len(a)
    for m in a:
        assert 3 <= len(m.courses) <= 5 and len(set(m.courses)) == len(m.courses)
        assert 1 <= len(m.tags) <= 3
        assert m.mode in seed.MODE and m.angkatan in (2024, 2025, 2026)


def test_tugas_terbuka_tidak_termasuk_yang_lewat():
    ids = {t["id"] for t in seed.tugas_terbuka(TASKS, "c0", HARI_INI, 0)}
    assert ids == {"t-besok", "t-uas"}
    ids = {t["id"] for t in seed.tugas_terbuka(TASKS, "c0", HARI_INI, 2)}
    assert ids == {"t-uas"}


def test_rencana_anchor_beririsan_cukup_lama():
    plans = seed.rencana_di_anchor(random.Random(5), ANCHORS, users(), HARI_INI)
    assert len(plans) == seed.RENCANA_PER_ANCHOR * len(ANCHORS)
    for i, a in enumerate(ANCHORS):
        target = {"mulai": seed.wib(HARI_INI, a["day_offset"], a["jam_mulai"]), "selesai": seed.wib(HARI_INI, a["day_offset"], a["jam_selesai"])}
        grup = plans[i * seed.RENCANA_PER_ANCHOR:(i + 1) * seed.RENCANA_PER_ANCHOR]
        assert all(p["course_id"] == a["course_id"] for p in grup)
        assert all(overlap_menit(p, target) >= 60 for p in grup)  # pasti muncul di deck akun demo
        assert sum(p["task_id"] == a["task_id"] for p in grup[:4]) == 4


def test_rencana_offline_punya_lokasi_online_tidak():
    plans = seed.rencana_di_anchor(random.Random(5), ANCHORS, users(), HARI_INI)
    assert all(p["catatan_lokasi"] == "Perpus Fasilkom lt. 2" for p in plans[:8])
    assert all(p["catatan_lokasi"] is None for p in plans[8:])


def test_rencana_acak_valid():
    plans = seed.rencana_acak(random.Random(7), COURSES, TASKS, users(), HARI_INI)
    assert len(plans) == seed.RENCANA_ACAK
    batas = HARI_INI + timedelta(days=14)
    per_task = {t["id"]: t for t in TASKS}
    for p in plans:
        mulai, selesai = iso(p["mulai"]), iso(p["selesai"])
        assert selesai > mulai and HARI_INI <= mulai < batas
        assert p["owner_id"] and p["mode"] in seed.MODE
        if p["task_id"]:
            t = per_task[p["task_id"]]
            assert t["course_id"] == p["course_id"]
            assert not t["deadline"] or t["deadline"] >= mulai.astimezone(seed.WIB).date().isoformat()
        assert (p["catatan_lokasi"] is None) == (p["mode"] == "online")


def test_semua_baris_rencana_punya_kolom_sama():
    # PostgREST menolak insert banyak baris yang kolomnya berbeda-beda
    plans = seed.rencana_di_anchor(random.Random(1), ANCHORS, users(), HARI_INI) + seed.rencana_acak(random.Random(1), COURSES, TASKS, users(), HARI_INI)
    assert len({tuple(sorted(p)) for p in plans}) == 1


def test_sesi_grup():
    grup = seed.sesi_grup(random.Random(3), COURSES, TASKS, ANCHORS, users(), HARI_INI)
    assert len(grup) == seed.JUMLAH_SESI_GRUP
    for i, g in enumerate(grup):
        s = g["sesi"]
        assert iso(s["selesai"]) > iso(s["mulai"]) and s["terbuka_grup"] is True
        assert (s["lokasi"] is None) == (s["mode"] == "online")
        assert (s["link_meet"] is None) == (s["mode"] == "offline")
        assert 2 <= len(g["anggota"]) <= 4
        assert [a["peran"] for a in g["anggota"]].count("host") == 1
        assert g["anggota"][0]["profile_id"] == g["host_id"]
    # dua Sesi pertama menempel di anchor demo
    assert grup[0]["sesi"]["course_id"] == "c0" and grup[0]["sesi"]["task_id"] == "t-uas"
    assert grup[1]["sesi"]["mulai"] == seed.wib(HARI_INI, 2, "19:00")


def test_baca_env(tmp_path):
    f = tmp_path / ".env"
    f.write_text('# komentar\nSUPABASE_URL="https://x.supabase.co"\nKOSONG=\nSALAH\n', encoding="utf-8")
    assert seed.baca_env(f) == {"SUPABASE_URL": "https://x.supabase.co", "KOSONG": ""}
    assert seed.baca_env(tmp_path / "tidak-ada") == {}


def test_potong():
    assert [list(x) for x in seed.potong(list(range(5)), 2)] == [[0, 1], [2, 3], [4]]
