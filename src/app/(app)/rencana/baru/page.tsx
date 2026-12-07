import { getMe } from "@/lib/me";
import { getReference } from "@/lib/reference";
import { PageHeader } from "@/components/page-header";
import { RencanaBaru } from "./rencana-baru";

export default async function RencanaBaruPage() {
  const { supabase, user } = await getMe();
  const { courses, tasks } = await getReference();
  const { data: mine } = await supabase.from("profile_courses").select("course_id").eq("profile_id", user.id);
  const myIds = new Set((mine ?? []).map((m) => m.course_id));
  const myCourses = courses.filter((c) => myIds.has(c.id));

  return (
    <main>
      <PageHeader title="Rencana baru" note="kapan mau nugas, matkul apa?" />
      <div className="px-4">
        <RencanaBaru courses={myCourses.length ? myCourses : courses} tasks={tasks} />
      </div>
    </main>
  );
}

// Per-user data on every request (Next 16 Cache Components).
export const instant = false;
