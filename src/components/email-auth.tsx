"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const inputClass = "min-h-11 w-full rounded-[10px] border-2 border-ink bg-white px-3 text-base";

/** Supabase auth error codes → what to tell the user (and what they can do about it). */
export function authErrorMessage(code: string | undefined, fallback: string) {
  switch (code) {
    case "user_already_exists":
    case "email_exists":
      return "Email ini sudah terdaftar. Masuk aja pakai email itu.";
    case "invalid_credentials":
      return "Email atau password salah. Cek lagi ya.";
    case "weak_password":
      return "Password terlalu lemah. Pakai minimal 8 karakter.";
    case "email_address_invalid":
      return "Format email belum benar.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";
    case "signup_disabled":
      return "Pendaftaran akun sedang ditutup. Pakai Coba demo dulu ya.";
    default:
      return fallback;
  }
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-err` : undefined })}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function PasswordInput(props: React.ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={`${inputClass} pr-12`} />
      <button
        type="button"
        onClick={() => setShow(!show)}
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-[10px] hover:bg-sunny-50"
      >
        {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </div>
  );
}

const signUpSchema = z.object({
  nama: z.string().trim().min(1, "Isi nama panggilanmu dulu").max(30, "Nama panggilan maksimal 30 huruf"),
  email: z.string().trim().email("Format email belum benar"),
  password: z.string().min(8, "Password minimal 8 karakter"),
});
type SignUpErrors = Partial<Record<keyof z.infer<typeof signUpSchema>, string>>;

/** Shown on Daftar/Masuk while a demo account is signed in. */
export function DemoNotice() {
  return (
    <p role="status" className="rounded-[10px] border-2 border-ink bg-sunny-50 p-3 text-sm">
      <strong>Kamu sedang pakai akun demo.</strong> Kalau daftar atau masuk di sini, akun demo-nya ditinggal ya.{" "}
      <Link href="/cari" className="font-semibold text-cobalt underline underline-offset-4">
        Kembali ke demo
      </Link>
    </p>
  );
}

/** Signs the demo (anonymous) account out first, so the new session belongs to the real account. */
async function leaveDemoIfNeeded(leaveDemo: boolean) {
  if (leaveDemo) await createClient().auth.signOut();
}

export function SignUpForm({ leaveDemo = false }: { leaveDemo?: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState({ nama: "", email: "", password: "" });
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const parsed = signUpSchema.safeParse(values);
    if (!parsed.success) {
      const errs: SignUpErrors = {};
      for (const i of parsed.error.issues) errs[i.path[0] as keyof SignUpErrors] ??= i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    await leaveDemoIfNeeded(leaveDemo);
    const { data, error } = await createClient().auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { data: { nama_panggilan: parsed.data.nama } },
    });
    setBusy(false);
    if (error) {
      setServerError(authErrorMessage(error.code, "Akun belum berhasil dibuat. Coba lagi sebentar ya."));
      return;
    }
    // Supabase answers a repeat sign-up for an existing email with a user that has no identities.
    if (data.user && data.user.identities?.length === 0) {
      setServerError(authErrorMessage("user_already_exists", ""));
      return;
    }
    if (!data.session) {
      setNotice("Akunmu sudah dibuat. Cek email untuk konfirmasi, lalu masuk.");
      return;
    }
    router.push("/onboarding");
    router.refresh();
  }

  if (notice) {
    return (
      <p role="status" className="rounded-[10px] border-2 border-ink bg-mint-50 p-3 font-semibold">
        {notice}
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Nama panggilan" error={errors.nama}>
        {(p) => <input {...p} value={values.nama} onChange={set("nama")} autoComplete="nickname" maxLength={30} className={inputClass} />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(p) => <input {...p} type="email" value={values.email} onChange={set("email")} autoComplete="email" inputMode="email" className={inputClass} />}
      </Field>
      <Field label="Password" error={errors.password}>
        {(p) => <PasswordInput {...p} value={values.password} onChange={set("password")} autoComplete="new-password" />}
      </Field>
      <p className="text-sm text-muted-foreground">Minimal 8 karakter.</p>
      {serverError ? (
        <p role="alert" className="rounded-[10px] border-2 border-destructive bg-pink-50 p-3 text-sm font-semibold">
          {serverError}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? "Membuat akun…" : "Daftar"}
      </Button>
      <p className="text-center">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-semibold text-cobalt underline underline-offset-4">
          Masuk
        </Link>
      </p>
    </form>
  );
}

const signInSchema = z.object({
  email: z.string().trim().email("Format email belum benar"),
  password: z.string().min(1, "Isi password-mu"),
});
type SignInErrors = Partial<Record<keyof z.infer<typeof signInSchema>, string>>;

export function SignInForm({ leaveDemo = false }: { leaveDemo?: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<SignInErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const parsed = signInSchema.safeParse(values);
    if (!parsed.success) {
      const errs: SignInErrors = {};
      for (const i of parsed.error.issues) errs[i.path[0] as keyof SignInErrors] ??= i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    await leaveDemoIfNeeded(leaveDemo);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
      setBusy(false);
      setServerError(authErrorMessage(error.code, "Belum bisa masuk. Coba lagi sebentar ya."));
      return;
    }
    const { data: profile } = await supabase.from("profiles").select("onboarded_at").eq("id", data.user.id).single();
    router.push(profile?.onboarded_at ? "/cari" : "/onboarding");
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Email" error={errors.email}>
        {(p) => <input {...p} type="email" value={values.email} onChange={set("email")} autoComplete="email" inputMode="email" className={inputClass} />}
      </Field>
      <Field label="Password" error={errors.password}>
        {(p) => <PasswordInput {...p} value={values.password} onChange={set("password")} autoComplete="current-password" />}
      </Field>
      {serverError ? (
        <p role="alert" className="rounded-[10px] border-2 border-destructive bg-pink-50 p-3 text-sm font-semibold">
          {serverError}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? "Masuk…" : "Masuk"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">Lupa password? Untuk sementara bikin akun baru ya.</p>
      <p className="text-center">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-semibold text-cobalt underline underline-offset-4">
          Daftar
        </Link>
      </p>
    </form>
  );
}
