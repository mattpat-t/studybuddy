"""API Python StudyBuddy (FastAPI, berjalan sebagai Vercel Function).

Endpoint:
  GET  /api/py/health   -> cek API hidup
  GET  /api/py/deck     -> kartu halaman Cari, sudah diurutkan + skor + alasan cocok
  POST /api/py/rencana  -> validasi isian form Rencana lalu simpan ke tabel plans

Lokal: `npm run dev:py` (uvicorn di port 8000); Next.js meneruskan /api/py/* ke sini.
"""

from __future__ import annotations

import os
import re
import sys
from datetime import datetime, timezone
from typing import Any

sys.path.insert(0, os.path.dirname(__file__))

from fastapi import Body, FastAPI, Header, HTTPException, Query  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402

from _matching import rank_cards  # noqa: E402
from _rencana import RencanaTidakValid, cek_isian_dasar, validasi_rencana  # noqa: E402
from _supabase import SupabaseError, current_user_id, insert, rpc, select  # noqa: E402

app = FastAPI(title="StudyBuddy Python API", docs_url="/api/py/docs", openapi_url="/api/py/openapi.json")

# deck_for di database sudah menyaring kandidat yang boleh tampil; ambil cukup banyak,
# lalu Python yang mengurutkan dan memotong sesuai limit.
KANDIDAT_MAKS = 200


def _token(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Butuh header Authorization: Bearer <token>")
    return authorization.split(" ", 1)[1].strip()


@app.get("/api/py/health")
def health() -> dict:
    return {"ok": True, "engine": "python"}


@app.get("/api/py/deck")
def deck(authorization: str | None = Header(default=None), limit: int = Query(default=30, ge=1, le=100)) -> dict:
    token = _token(authorization)
    try:
        kandidat = rpc("deck_for", {"p_limit": KANDIDAT_MAKS}, token) or []
        task_ids = sorted({c["task_id"] for c in kandidat if c.get("task_id")})
        singkatan = {}
        if task_ids:
            rows = select("tasks", {"select": "id,singkatan", "id": f"in.({','.join(task_ids)})"}, token) or []
            singkatan = {r["id"]: r.get("singkatan") for r in rows}
    except SupabaseError as e:
        raise _gagal(e) from e
    return {"engine": "python", "cards": rank_cards(kandidat, singkatan, limit)}


_UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")


def _uuid(nilai: Any) -> bool:
    """Hanya id berbentuk UUID yang dikirim ke database (isian lain langsung ditolak validasi)."""
    return isinstance(nilai, str) and bool(_UUID.match(nilai))


def _gagal(e: SupabaseError) -> HTTPException:
    return HTTPException(status_code=401 if e.status in (401, 403) else 502, detail=str(e))


@app.post("/api/py/rencana", status_code=201)
def buat_rencana(isian: dict[str, Any] = Body(...), authorization: str | None = Header(default=None)) -> Any:
    token = _token(authorization)
    now = datetime.now(timezone.utc)
    # Kotak kosong / format salah: balas langsung tanpa memanggil database.
    dasar = cek_isian_dasar(isian, now=now)
    if dasar:
        return JSONResponse(status_code=422, content={"errors": dasar})
    try:
        owner_id = current_user_id(token)
        course_id = isian.get("course_id")
        courses: set[str] = set()
        if _uuid(course_id):
            courses = {r["id"] for r in select("courses", {"select": "id", "id": f"eq.{course_id}"}, token) or []}
        pilihan = isian.get("task")
        task = None
        if _uuid(pilihan):
            rows = select("tasks", {"select": "id,course_id,deadline", "id": f"eq.{pilihan}"}, token) or []
            task = rows[0] if rows else None
        baris = validasi_rencana(isian, now=now, courses=courses, task=task)
        baru = insert("plans", {"owner_id": owner_id, **baris}, token)
    except RencanaTidakValid as e:
        return JSONResponse(status_code=422, content={"errors": e.errors})
    except SupabaseError as e:
        raise _gagal(e) from e
    return {"engine": "python", "id": baru["id"]}
