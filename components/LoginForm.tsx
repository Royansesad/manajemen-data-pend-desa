"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, KeyRound, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { loginAction } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/action-forms";
import { Alert, Field, inputCls } from "@/components/ui";

export type DemoAccount = { role: string; email: string; password: string; name: string };

export function LoginForm({ demoAccounts }: { demoAccounts: DemoAccount[] }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full max-w-md">
      <div className="mb-8">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-moss">Ruang Kerja Digital</p>
        <h1 className="font-display text-[1.95rem] font-semibold leading-[1.05] tracking-[-0.025em] text-forest-deep min-[400px]:text-[2.3rem] sm:text-[2.7rem]">
          Masuk ke ruang kerja desa.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Kelola data penduduk, surat, aset, dan informasi desa dalam satu tempat yang aman.
        </p>
      </div>

      <form action={action} className="surface space-y-5 p-6 sm:p-7" noValidate>
        {state?.message ? <Alert tone="error">{state.message}</Alert> : null}
        <Field label="Email" htmlFor="email" error={state?.errors?.email} required>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="email" name="email" type="email" autoComplete="email" inputMode="email" required
              value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@desa.id" className={`${inputCls} pl-10`}
            />
          </div>
        </Field>
        <Field label="Kata sandi" htmlFor="password" error={state?.errors?.password} required>
          <div className="relative">
            <KeyRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required
              value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi" className={`${inputCls} pl-10 pr-11`}
            />
            <button
              type="button" onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
        <SubmitButton className="w-full py-3" pendingText="Memverifikasi…" icon={<ShieldCheck size={17} />}>
          Masuk dengan aman
        </SubmitButton>
        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-muted">
          <ShieldCheck size={12} className="shrink-0 text-moss" />
          Koneksi terenkripsi · Sesi tersimpan aman di server
        </p>
      </form>

      {demoAccounts.length > 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#cfc7b6] bg-[#f9f6ef] p-4">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles size={14} className="text-clay" />
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">Akun demo · klik untuk mengisi</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email} type="button"
                onClick={() => { setEmail(acc.email); setPassword(acc.password); }}
                disabled={pending}
                className="rounded-xl border border-line bg-paper px-3 py-2.5 text-left transition hover:border-moss hover:bg-white disabled:opacity-60"
              >
                <span className="block text-[11px] font-bold text-forest-deep">{acc.role}</span>
                <span className="mt-0.5 block truncate text-[10px] text-muted">{acc.email}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">Akun demo hanya untuk pengujian. Nonaktifkan mode demo sebelum aplikasi dipakai nyata.</p>
        </div>
      ) : null}

      <div className="mt-6 flex items-center justify-between text-xs text-muted">
        <span>Butuh informasi desa?</span>
        <Link href="/berita" className="font-semibold text-moss underline decoration-moss/30 underline-offset-4 hover:decoration-moss">
          Buka portal berita →
        </Link>
      </div>
    </div>
  );
}
