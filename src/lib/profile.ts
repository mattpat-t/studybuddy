import type { SupabaseClient } from "@supabase/supabase-js";

/** Angkatan choices, newest first (Q6: required, 2021–2026). */
export const ANGKATAN = [2026, 2025, 2024, 2023, 2022, 2021];

/** A fresh seed for the DiceBear avatar ("Acak avatar"). */
export function randomAvatarKey() {
  return `acak-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Replace a user's matkul and learning-style stickers with exactly these choices.
 * Deleting first means un-ticking a chip really removes it (upsert alone would keep it).
 */
export async function saveCoursesAndTags(supabase: SupabaseClient, profileId: string, courseIds: string[], tagKeys: string[]) {
  const steps = [
    await supabase.from("profile_courses").delete().eq("profile_id", profileId).not("course_id", "in", `(${courseIds.join(",") || "00000000-0000-0000-0000-000000000000"})`),
    await supabase.from("profile_courses").upsert(courseIds.map((course_id) => ({ profile_id: profileId, course_id }))),
    await supabase.from("profile_tags").delete().eq("profile_id", profileId).not("tag_key", "in", `(${tagKeys.map((t) => `"${t}"`).join(",") || '""'})`),
    await supabase.from("profile_tags").upsert(tagKeys.map((tag_key) => ({ profile_id: profileId, tag_key }))),
  ];
  return steps.find((r) => r.error)?.error ?? null;
}
