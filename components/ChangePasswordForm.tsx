"use client";

import { useActionState, useState } from "react";
import { KeyRound } from "lucide-react";
import { changePassword } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/action-forms";
import { Alert, Field, inputCls } from "@/components/ui";

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePassword, undefined);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <form action={action} className="max-w-xl space-y-4" noValidate>
      {state?.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}
      <Field label="Kata sandi saat ini" htmlFor="current_password" error={state?.errors?.current_password} required>
        <input
          id="current_password" name="current_password" type="password" autoComplete="current-password" required
          value={current} onChange={(e) => setCurrent(e.target.value)}
          placeholder="Masukkan kata sandi saat ini" className={inputCls}
        />
      </Field>
      <Field
        label="Kata sandi baru" htmlFor="new_password" error={state?.errors?.new_password} required
        hint="Minimal 10 karakter, mengandung huruf besar, huruf kecil, angka, dan simbol."
      >
        <input
          id="new_password" name="new_password" type="password" autoComplete="new-password" required
          value={next} onChange={(e) => setNext(e.target.value)}
          placeholder="Contoh: SandiBaru#2026" className={inputCls}
        />
      </Field>
      <Field label="Ulangi kata sandi baru" htmlFor="confirm_password" error={state?.errors?.confirm_password} required>
        <input
          id="confirm_password" name="confirm_password" type="password" autoComplete="new-password" required
          value={confirm} onChange={(e) => setConfirm(e.target.value)}
          placeholder="Ketik ulang kata sandi baru" className={inputCls}
        />
      </Field>
      <SubmitButton pendingText="Menyimpan kata sandi…" icon={<KeyRound size={16} />}>Simpan Kata Sandi Baru</SubmitButton>
    </form>
  );
}
