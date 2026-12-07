import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DemoButton } from "@/components/auth-buttons";
import { DemoNotice, SignUpForm } from "@/components/email-auth";
import { Logo } from "@/components/logo";

export default async function DaftarPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  // A real account that's already signed in goes to the deck; a demo account may still sign up or sign in.
  const fromDemo = data.user?.is_anonymous === true;
  if (data.user && !fromDemo) redirect("/cari");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 py-6">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1 self-start font-semibold">
        <ArrowLeft className="size-5" aria-hidden /> Kembali
      </Link>
      <div className="flex flex-1 flex-col justify-center py-4">
        <div className="sticker-card rotate-1 space-y-6 p-6">
          <div className="space-y-2 text-center">
            <Logo className="mx-auto" />
            <h1 className="text-3xl font-bold">Bikin akun</h1>
            <p className="font-hand text-xl text-muted-foreground">abis ini pilih matkul & bikin Rencana pertama</p>
          </div>
          {fromDemo ? <DemoNotice /> : null}
          <SignUpForm leaveDemo={fromDemo} />
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="h-0.5 flex-1 bg-ink/15" /> atau <span className="h-0.5 flex-1 bg-ink/15" />
            </div>
            <DemoButton size="md" />
          </div>
        </div>
      </div>
    </main>
  );
}

// Reads the login session on every request (Next 16 Cache Components).
export const instant = false;
