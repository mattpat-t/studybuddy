"""Unit test mesin pencocokan Python (jalankan: npm run test:py)."""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "api"))

from _matching import alasan_cocok, durasi_bareng, rank_cards, skor_cocok  # noqa: E402


def kartu(id_, tugas=False, irisan=60, mode=False, gaya=0, mulai="2026-12-10T06:00:00+00:00", kind="orang", **kw):
    return {"kind": kind, "target_plan_id": id_ if kind == "orang" else None, "target_session_id": id_ if kind == "grup" else None,
            "tugas_sama": tugas, "irisan_menit": irisan, "mode_sama": mode, "gaya_sama": gaya, "mulai": mulai,
            "task_id": kw.get("task_id"), "task_judul": kw.get("task_judul")}


def test_durasi_bareng_sama_dengan_frontend():
    assert durasi_bareng(45) == "bareng 45 menit"
    assert durasi_bareng(180) == "bareng 3 jam"
    assert durasi_bareng(210) == "bareng 3,5 jam"


def test_alasan_cocok():
    k = kartu("a", tugas=True, irisan=240, gaya=2, task_id="t1", task_judul="Belajar UAS")
    assert alasan_cocok(k, "UAS") == "sama-sama UAS · bareng 4 jam · gaya belajar mirip"
    assert alasan_cocok(kartu("b", irisan=90)) == "bareng 1,5 jam"
    assert alasan_cocok(kartu("c", tugas=True, irisan=60)) == "sama-sama belajar umum · bareng 1 jam"


def test_skor_batas_0_sampai_100():
    assert skor_cocok(kartu("a", tugas=True, irisan=600, mode=True, gaya=9)) == 100
    assert skor_cocok(kartu("b", irisan=0)) == 0
    assert skor_cocok(kartu("c", tugas=True, irisan=120, mode=True)) == 40 + 18 + 15


def test_urutan_tugas_sama_dulu_lalu_irisan_terlama():
    hasil = rank_cards([
        kartu("irisan-lama", irisan=300, mode=True, gaya=3),
        kartu("tugas-sama-pendek", tugas=True, irisan=60),
        kartu("tugas-sama-lama", tugas=True, irisan=180),
    ])
    assert [k["target_plan_id"] for k in hasil] == ["tugas-sama-lama", "tugas-sama-pendek", "irisan-lama"]


def test_seri_dipecah_mode_gaya_lalu_jam_mulai():
    hasil = rank_cards([
        kartu("mulai-siang", irisan=120, mulai="2026-12-10T07:00:00+00:00"),
        kartu("mulai-pagi", irisan=120, mulai="2026-12-10T02:00:00+00:00"),
        kartu("gaya-mirip", irisan=120, gaya=1),
        kartu("mode-sama", irisan=120, mode=True),
    ])
    assert [k["target_plan_id"] for k in hasil] == ["mode-sama", "gaya-mirip", "mulai-pagi", "mulai-siang"]


def test_target_ganda_hanya_sekali_dan_limit():
    hasil = rank_cards([kartu("x"), kartu("x"), kartu("s", kind="grup"), kartu("y")], limit=2)
    assert len(hasil) == 2
    semua = rank_cards([kartu("x"), kartu("x"), kartu("s", kind="grup")])
    assert len(semua) == 2
    assert all("skor" in k and "alasan" in k for k in semua)
