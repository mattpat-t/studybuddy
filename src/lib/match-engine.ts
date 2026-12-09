import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DeckCard } from "@/lib/types";

export type DeckResult = { cards: DeckCard[]; engine: "python" | "sql" };

/**
 * Kartu halaman Cari dari mesin pencocokan Python (`api/index.py`, endpoint /api/py/deck).
 * Token login pengguna diteruskan, jadi RLS tetap berlaku di sisi Python.
 * Kalau API Python tidak bisa dihubungi, kembali ke urutan dari fungsi database `deck_for`
 * supaya halaman Cari tetap jalan.
 */
export async function fetchDeck(supabase: SupabaseClient, limit = 30): Promise<DeckResult> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") || host?.startsWith("127.") ? "http" : "https");

  if (session && host) {
    try {
      const res = await fetch(`${proto}://${host}/api/py/deck?limit=${limit}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const body = (await res.json()) as { cards: DeckCard[] };
        return { cards: body.cards, engine: "python" };
      }
      console.warn(`[match-engine] API Python membalas ${res.status}, pakai urutan database`);
    } catch (e) {
      console.warn("[match-engine] API Python tidak bisa dihubungi, pakai urutan database", e);
    }
  }

  const { data } = await supabase.rpc("deck_for", { p_limit: limit });
  return { cards: (data ?? []) as DeckCard[], engine: "sql" };
}
