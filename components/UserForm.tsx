"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { KeyRound, Save, ShieldCheck, UserCog } from "lucide-react";
import { SubmitButton } from "@/components/action-forms";
import { Alert, Card, Field, inputCls, selectCls, selectStyle } from "@/components/ui";
import { createUser, updateUser } from "@/lib/actions/users";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES, type Role } from "@/lib/constants";

export type UserFormValues = { name: string; email: string; role: Role; isActive: boolean };

export function UserForm({ mode, id, initial, isSelf = false }: { mode: "create" | "edit"; id?: string; initial?: UserFormValues; isSelf?: boolean }) {
  const base: UserFormValues = initial ?? { name: "", email: "", role: "petugas", isActive: true };
  const action = mode === "edit" ? updateUser : createUser;
  const [state, formAction] = useActionState(action, undefined);
  const data: UserFormValues = state?.values ? ({ ...base, ...state.values } as UserFormValues) : base;
  const isActive = state?.values ? state.values.is_active === "on" : base.isActive;
  const [role, setRole] = useState<Role>(base.role);
  const shownRole: Role = state?.values ? data.role : role;
  const e = state?.errors;

  return (
    <form action={formAction} className="grid items-start gap-5 xl:grid-cols-[1fr_21rem]">
      {mode === "edit" && id ? <input type="hidden" name="id" value={id} /> : null}
      <div className="space-y-5">
        {state?.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><UserCog size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Profil Akun</h2>
              <p className="text-xs text-muted">Nama dan email digunakan untuk identitas login dan jejak audit.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama lengkap" htmlFor="name" error={e?.name} required>
              <input id="name" name="name" defaultValue={data.name} required minLength={3} maxLength={100} placeholder="Nama pengguna" className={inputCls} />
            </Field>
            <Field label="Email" htmlFor="email" error={e?.email} required hint="Email harus unik dan disimpan terenkripsi.">
              <input id="email" name="email" type="email" defaultValue={data.email} required placeholder="nama@desa.id" className={inputCls} />
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><ShieldCheck size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Peran & Akses</h2>
              <p className="text-xs text-muted">Peran menentukan halaman dan tindakan yang boleh dilakukan pengguna.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Peran pengguna" htmlFor="role" error={e?.role} required>
              <select
                key={`role-${data.role}`}
                id="role" name="role" defaultValue={data.role}
                onChange={(ev) => setRole(ev.target.value as Role)}
                className={selectCls} style={selectStyle}
              >
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </Field>
            <div className="flex items-start rounded-xl border border-line bg-[#faf8f3] p-3.5">
              <p className="text-xs leading-relaxed text-muted"><span className="font-semibold text-ink">{ROLE_LABELS[shownRole]}.</span> {ROLE_DESCRIPTIONS[shownRole]}</p>
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <div className="mb-4 flex items-center gap-2 text-moss"><KeyRound size={16} /><h3 className="text-sm font-semibold text-forest-deep">Kata Sandi</h3></div>
            <Field
              label={mode === "create" ? "Kata sandi awal" : "Kata sandi baru (opsional)"}
              htmlFor="password" error={e?.password}
              hint={mode === "create" ? "Minimal 10 karakter, mengandung huruf besar, huruf kecil, angka, dan simbol." : "Biarkan kosong jika tidak ingin mengganti kata sandi. Mengganti kata sandi akan mengakhiri semua sesi pengguna ini."}
              required={mode === "create"}
            >
              <input
                id="password" name="password" type="password" autoComplete="new-password"
                defaultValue={state?.values?.password ?? ""}
                required={mode === "create"} minLength={mode === "create" ? 10 : undefined} maxLength={128}
                placeholder={mode === "create" ? "Contoh: PetugasBaru#2026" : "Kosongkan jika tetap"} className={inputCls}
              />
            </Field>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-[#faf8f3] p-3.5">
              <input type="checkbox" name="is_active" defaultChecked={isActive} className="mt-0.5 h-4 w-4 accent-[#10392c]" />
              <span>
                <span className="block text-[13px] font-semibold text-ink">Akun aktif</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                  {isSelf ? "Anda tidak dapat menonaktifkan akun yang sedang digunakan." : "Jika dinonaktifkan, pengguna tidak dapat masuk dan semua sesinya diakhiri."}
                </span>
              </span>
            </label>
          </div>
        </Card>
      </div>

      <aside className="xl:sticky xl:top-24">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold text-forest-deep">{mode === "create" ? "Buat Akun Pengguna" : "Simpan Perubahan Akun"}</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">Perubahan peran dan status akun langsung berlaku pada pemeriksaan izin di server.</p>
          <div className="mt-5 flex flex-col gap-2">
            <SubmitButton className="w-full py-2.5" pendingText="Menyimpan akun…" icon={<Save size={16} />}>{mode === "create" ? "Buat Pengguna" : "Simpan Perubahan"}</SubmitButton>
            <Link href="/dashboard/pengguna" className="inline-flex w-full items-center justify-center rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">Batal</Link>
          </div>
        </Card>
      </aside>
    </form>
  );
}
