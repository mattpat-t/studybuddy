"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.4h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.8 3.3-8.1Z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.7 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.6-2.8Z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.1 7.1l3.6 2.8C6.6 7.3 9.1 5.4 12 5.4Z" />
    </svg>
  );
}

/** "Coba demo": creates a fresh, private demo account for this visitor (Q2) and opens the deck. */
export function DemoButton({ size = "lg", className }: { size?: "md" | "lg"; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data: existing } = await supabase.auth.getUser();
    if (!existing.user) {
      const { error: e } = await supabase.auth.signInAnonymously();
      if (e) {
        setBusy(false);
        setError("Akun demo lagi nggak bisa dibuat. Coba lagi sebentar ya.");
        return;
      }
    }
    const { error: e2 } = await supabase.rpc("setup_demo_account");
    if (e2 && !existing.user) {
      setBusy(false);
      setError("Data demo gagal disiapkan. Coba muat ulang halaman.");
      return;
    }
    router.push("/cari");
    router.refresh();
  }

  return (
    <div className={className}>
      <Button size={size} className="w-full" onClick={start} disabled={busy}>
        <Sparkles aria-hidden />
        {busy ? "Nyiapin akun demo…" : "Coba demo"}
      </Button>
      {error ? <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{error}</p> : null}
    </div>
  );
}

export function GoogleButton() {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      size="lg"
      className="w-full"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await createClient().auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: `${window.location.origin}/auth/callback` },
        });
      }}
    >
      <GoogleMark />
      {busy ? "Membuka Google…" : "Masuk pakai Google"}
    </Button>
  );
}
