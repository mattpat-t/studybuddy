"""Klien REST Supabase minimal (stdlib saja) untuk API Python.

Setiap permintaan memakai token login pengguna, jadi Row Level Security tetap berlaku:
API Python hanya bisa membaca data yang memang boleh dibaca pengguna itu.
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.parse
import urllib.request
from typing import Any


class SupabaseError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


def _config() -> tuple[str, str]:
    url = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    key = os.environ.get("SUPABASE_ANON_KEY") or os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY")
    if not url or not key:
        raise SupabaseError(500, "SUPABASE_URL / anon key belum diatur")
    return url.rstrip("/"), key


def _request(method: str, path: str, token: str, body: Any | None = None, extra: dict[str, str] | None = None) -> Any:
    url, key = _config()
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        f"{url}{path}",
        data=data,
        method=method,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            **(extra or {}),
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            return json.loads(res.read() or b"null")
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:300]
        raise SupabaseError(e.code, detail) from e
    except urllib.error.URLError as e:
        raise SupabaseError(502, str(e.reason)) from e


def rpc(fn: str, args: dict[str, Any], token: str) -> Any:
    return _request("POST", f"/rest/v1/rpc/{fn}", token, args)


def select(table: str, query: dict[str, str], token: str) -> Any:
    return _request("GET", f"/rest/v1/{table}?{urllib.parse.urlencode(query)}", token)


def insert(table: str, row: dict[str, Any], token: str, returning: str = "id") -> dict[str, Any]:
    """Tambah satu baris; RLS memastikan pengguna hanya bisa menulis datanya sendiri."""
    hasil = _request(
        "POST",
        f"/rest/v1/{table}?{urllib.parse.urlencode({'select': returning})}",
        token,
        row,
        {"Prefer": "return=representation"},
    )
    return hasil[0] if isinstance(hasil, list) else hasil


def current_user_id(token: str) -> str:
    """Id pengguna pemilik token (Supabase Auth memeriksa token, bukan kita)."""
    data = _request("GET", "/auth/v1/user", token)
    if not isinstance(data, dict) or not data.get("id"):
        raise SupabaseError(401, "Token login tidak valid")
    return data["id"]
