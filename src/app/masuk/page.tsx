import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DemoButton } from "@/components/auth-buttons";
import { DemoNotice, SignInForm } from "@/components/email-auth";
import { Logo } from "@/components/logo";

// Google sign-in is hidden until its OAuth client is set up (GoogleButton stays in auth-buttons.tsx).
export default async function MasukPage({ searchParams }: PageProps<"/masuk">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  // A real account that's already signed in goes to the deck; a demo account may still sign up or sign in.
  const fromDemo = data.user?.is_anonymous === true;
  if (data.user && !fromDemo) redirect("/cari");
  const { gagal } = await searchParams;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 py-6">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1 self-start font-semibold">
        <ArrowLeft className="size-5" aria-hidden /> Kembali
      </Link>
      <div className="flex flex-1 flex-col justify-center py-4">
        <div className="sticker-card -rotate-1 space-y-6 p-6">
          <div className="space-y-2 text-center">
            <Logo className="mx-auto" />
            <h1 className="text-3xl font-bold">Masuk</h1>
            <p className="text-muted-foreground">Matkul sama, jam cocok, langsung janjian.</p>
          </div>
          {gagal ? (
            <p role="alert" className="rounded-[10px] border-2 border-destructive bg-pink-50 p-3 text-sm font-semibold">
              Login belum berhasil. Coba lagi, atau pakai akun demo dulu.
            </p>
          ) : null}
          {fromDemo ? <DemoNotice /> : null}
          <SignInForm leaveDemo={fromDemo} />
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="h-0.5 flex-1 bg-ink/15" /> atau <span className="h-0.5 flex-1 bg-ink/15" />
            </div>
            <DemoButton size="md" />
            <p className="text-center font-hand text-lg text-muted-foreground">Akun demo hilang sendiri setelah 24 jam</p>
          </div>
        </div>
      </div>
    </main>
  );
}

// Reads the login session on every request, so it can't be part of the static shell (Next 16 Cache Components).
export const instant = false;
