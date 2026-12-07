import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Course, KudosSticker, StyleTag, Task } from "@/lib/types";

/** Courses, tugas, style tags and kudos stickers: small, static tables. */
export const getReference = cache(async () => {
  const supabase = await createClient();
  const [courses, tasks, tags, stickers] = await Promise.all([
    supabase.from("courses").select("id,kode,nama,singkatan,warna_stiker").order("nama"),
    supabase.from("tasks").select("id,course_id,judul,jenis,singkatan,deadline").order("deadline", { nullsFirst: false }).order("judul"),
    supabase.from("style_tags").select("key,label").order("label"),
    supabase.from("kudos_stickers").select("key,label"),
  ]);
  return {
    courses: (courses.data ?? []) as Course[],
    tasks: (tasks.data ?? []) as Task[],
    tags: (tags.data ?? []) as StyleTag[],
    stickers: (stickers.data ?? []) as KudosSticker[],
  };
});
