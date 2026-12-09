"""Tes endpoint API Python (api/index.py) dengan FastAPI TestClient.

Panggilan ke Supabase diganti data palsu, jadi tes ini tidak butuh internet atau database.
"""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "api"))

import index  # noqa: E402
from _supabase import SupabaseError  # noqa: E402

COURSE = "11111111-1111-1111-1111-111111111111"
TASK = "33333333-3333-3333-3333-333333333333"
USER = "55555555-5555-5555-5555-555555555555"
AUTH = {"Authorization": "Bearer token-uji"}


class SupabasePalsu:
    """Pengganti fungsi rpc/select/insert/current_user_id; mencatat apa yang dipanggil."""

    def __init__(self):
        self.kandidat: list[dict] = []
        self.tabel = {
            "courses": [{"id": COURSE}],
            "tasks": [{"id": TASK, "course_id": COURSE, "deadline": None, "singkatan": "TM 8"}],
        }
        self.disimpan: list[tuple[str, dict]] = []
        self.token: list[str] = []
        self.gagal: SupabaseError | None = None

    def _cek(self, token):
        self.token.append(token)
        if self.gagal:
            raise self.gagal

    def rpc(self, fn, args, token):
        self._cek(token)
        assert fn == "deck_for"
        return self.kandidat

    def select(self, table, query, token):
        self._cek(token)
        rows = self.tabel[table]
        filter_id = query.get("id", "")
        if filter_id.startswith("eq."):
            return [r for r in rows if r["id"] == filter_id[3:]]
        if filter_id.startswith("in.("):
            ids = filter_id[4:-1].split(",")
            return [r for r in rows if r["id"] in ids]
        return rows

    def insert(self, table, row, token, returning="id"):
        self._cek(token)
        self.disimpan.append((table, row))
        return {"id": "66666666-6666-6666-6666-666666666666"}

    def current_user_id(self, token):
        self._cek(token)
        return USER


@pytest.fixture
def db(monkeypatch):
    palsu = SupabasePalsu()
    for nama in ("rpc", "select", "insert", "current_user_id"):
        monkeypatch.setattr(index, nama, getattr(palsu, nama))
    return palsu


@pytest.fixture
def client():
    return TestClient(index.app)


def kartu(target, **ubah):
    dasar = {
        "kind": "orang",
        "target_plan_id": target,
        "target_session_id": None,
        "task_id": TASK,
        "task_judul": "Tugas Mandiri 8",
        "irisan_menit": 120,
        "tugas_sama": False,
        "mode_sama": False,
        "gaya_sama": 0,
        "mulai": "2026-12-10T06:00:00+00:00",
    }
    dasar.update(ubah)
    return dasar


def test_health(client):
    assert client.get("/api/py/health").json() == {"ok": True, "engine": "python"}


def test_dokumentasi_api_tersedia(client):
    paths = client.get("/api/py/openapi.json").json()["paths"]
    assert {"/api/py/health", "/api/py/deck", "/api/py/rencana"} <= set(paths)


def test_deck_butuh_login(client, db):
    assert client.get("/api/py/deck").status_code == 401
    assert client.get("/api/py/deck", headers={"Authorization": "Basic abc"}).status_code == 401
    assert db.token == []  # tanpa token, Supabase tidak dipanggil sama sekali


def test_deck_mengurutkan_dan_memberi_alasan(client, db):
    db.kandidat = [kartu("a", irisan_menit=60), kartu("b", tugas_sama=True), kartu("c", irisan_menit=240)]
    res = client.get("/api/py/deck?limit=2", headers=AUTH)
    assert res.status_code == 200
    body = res.json()
    assert body["engine"] == "python"
    assert [c["target_plan_id"] for c in body["cards"]] == ["b", "c"]
    assert body["cards"][0]["alasan"] == "sama-sama TM 8 · bareng 2 jam"
    assert all(t == "token-uji" for t in db.token)  # token pengguna diteruskan, jadi RLS berlaku


def test_deck_limit_dibatasi(client, db):
    assert client.get("/api/py/deck?limit=0", headers=AUTH).status_code == 422
    assert client.get("/api/py/deck?limit=101", headers=AUTH).status_code == 422


def test_deck_token_ditolak_supabase(client, db):
    db.gagal = SupabaseError(401, "JWT expired")
    assert client.get("/api/py/deck", headers=AUTH).status_code == 401


def test_deck_supabase_bermasalah(client, db):
    db.gagal = SupabaseError(500, "boom")
    assert client.get("/api/py/deck", headers=AUTH).status_code == 502


def isian(**ubah):
    dasar = {"course_id": COURSE, "task": TASK, "tanggal": None, "jam": [13 * 60, 16 * 60], "mode": "online", "lokasi": ""}
    dasar.update(ubah)
    return dasar


def besok():
    from datetime import datetime, timedelta, timezone

    return (datetime.now(timezone(timedelta(hours=7))) + timedelta(days=1)).date().isoformat()


def test_rencana_disimpan_dengan_owner_dari_token(client, db):
    res = client.post("/api/py/rencana", json=isian(tanggal=besok()), headers=AUTH)
    assert res.status_code == 201
    assert res.json() == {"engine": "python", "id": "66666666-6666-6666-6666-666666666666"}
    table, row = db.disimpan[0]
    assert table == "plans"
    assert row["owner_id"] == USER
    assert row["course_id"] == COURSE and row["task_id"] == TASK
    assert row["catatan_lokasi"] is None


def test_rencana_tidak_valid_tidak_disimpan(client, db):
    res = client.post("/api/py/rencana", json=isian(tanggal=besok(), jam=[16 * 60, 13 * 60], mode="x"), headers=AUTH)
    assert res.status_code == 422
    assert set(res.json()["errors"]) == {"jam", "mode"}
    assert db.disimpan == []


def test_rencana_id_aneh_tidak_dikirim_ke_database(client, db):
    res = client.post("/api/py/rencana", json=isian(tanggal=besok(), course_id="1 or 1=1", task="umum"), headers=AUTH)
    assert res.status_code == 422
    assert "course_id" in res.json()["errors"]
    assert db.disimpan == []


def test_rencana_butuh_login(client, db):
    assert client.post("/api/py/rencana", json=isian(tanggal=besok())).status_code == 401
    assert db.disimpan == []


def test_rencana_ditolak_rls(client, db):
    db.gagal = SupabaseError(403, "new row violates row-level security policy")
    assert client.post("/api/py/rencana", json=isian(tanggal=besok()), headers=AUTH).status_code == 401


def test_rencana_kosong_dibalas_tanpa_memanggil_database(client, db):
    res = client.post("/api/py/rencana", json=isian(tanggal=besok(), course_id="", task=""), headers=AUTH)
    assert res.status_code == 422
    assert set(res.json()["errors"]) == {"course_id", "task"}
    assert db.token == []
