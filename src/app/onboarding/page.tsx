import { redirect } from "next/navigation";
import { getMe } from "@/lib/me";
import { getReference } from "@/lib/reference";
import { Onboarding } from "./onboarding";

export default async function OnboardingPage() {
  const { profile } = await getMe();
  if (profile.onboarded_at) redirect("/cari");
  const { courses, tasks, tags } = await getReference();
  return <Onboarding courses={courses} tasks={tasks} tags={tags} />;
}

// Reads the login session on every request, so it can't be part of the static shell (Next 16 Cache Components).
export const instant = false;
