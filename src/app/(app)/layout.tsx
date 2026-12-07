import { redirect } from "next/navigation";
import { getMe, unreadSessions } from "@/lib/me";
import { BottomNav } from "@/components/bottom-nav";
import { ToastProvider } from "@/components/toast";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { profile } = await getMe();
  if (!profile.onboarded_at) redirect("/onboarding");
  const unread = await unreadSessions();

  return (
    <ToastProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col pb-24">{children}</div>
      <BottomNav unread={unread} />
    </ToastProvider>
  );
}

// Reads the login session on every request, so it can't be part of the static shell (Next 16 Cache Components).
export const instant = false;
