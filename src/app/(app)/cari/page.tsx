import { getMe } from "@/lib/me";
import { getReference } from "@/lib/reference";
import { PageHeader } from "@/components/page-header";
import { DeckView } from "./deck-view";
import type { DeckCard } from "@/lib/types";

export default async function CariPage() {
  const { supabase, profile } = await getMe();
  const { courses, tags, tasks } = await getReference();
  const [{ data: cards }, { count }] = await Promise.all([
    supabase.rpc("deck_for", { p_limit: 30 }),
    supabase.from("plans").select("*", { count: "exact", head: true }).eq("owner_id", profile.id).eq("status", "aktif").gt("selesai", new Date().toISOString()),
  ]);

  return (
    <main>
      <PageHeader title="Cari temen nugas" note={profile.is_demo ? "mode demo · swipe kanan buat ngajak" : "swipe kanan buat ngajak"} />
      <DeckView
        initial={(cards ?? []) as DeckCard[]}
        courses={courses}
        tags={tags}
        tasks={tasks}
        hasActivePlan={(count ?? 0) > 0}
        isDemo={profile.is_demo}
        me={{ name: profile.nama_panggilan, seed: profile.avatar_key, url: profile.avatar_url }}
      />
    </main>
  );
}

// Per-user data on every request (Next 16 Cache Components).
export const instant = false;
