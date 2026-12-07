import { getMe } from "@/lib/me";
import { getReference } from "@/lib/reference";
import { PageHeader } from "@/components/page-header";
import { EditProfileForm } from "./edit-profile-form";

export default async function EditProfilPage() {
  const { supabase, profile } = await getMe();
  const { courses, tags } = await getReference();
  const [{ data: myCourses }, { data: myTags }] = await Promise.all([
    supabase.from("profile_courses").select("course_id").eq("profile_id", profile.id),
    supabase.from("profile_tags").select("tag_key").eq("profile_id", profile.id),
  ]);

  return (
    <main>
      <PageHeader title="Edit profil" note="biar temen nugas kenal kamu" />
      <div className="px-4">
        <EditProfileForm
          profile={{
            id: profile.id,
            nama_panggilan: profile.nama_panggilan,
            angkatan: profile.angkatan,
            bio: profile.bio,
            avatar_key: profile.avatar_key,
            avatar_url: profile.avatar_url,
          }}
          courses={courses}
          tags={tags}
          initialCourses={(myCourses ?? []).map((c) => c.course_id)}
          initialTags={(myTags ?? []).map((t) => t.tag_key)}
        />
      </div>
    </main>
  );
}

// Per-user data on every request (Next 16 Cache Components).
export const instant = false;
