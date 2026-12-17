"use client";

import { useActionState } from "react";
import Link from "next/link";
import { FilePlus2, Send } from "lucide-react";
import { SubmitButton } from "@/components/action-forms";
import { Alert, Card, Field, inputCls, selectCls, selectStyle, textareaCls } from "@/components/ui";
import { createLetter } from "@/lib/actions/letters";
import { LETTER_TYPES } from "@/lib/constants";

export function LetterForm() {
  const [state, action] = useActionState(createLetter, undefined);
  const data = state?.values ?? {};
  const e = state?.errors;

  return (
    <form action={action} className="grid items-start gap-5 xl:grid-cols-[1fr_21rem]">
      <div className="space-y-5">
        {state?.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-forest-deep">Data Pemohon</h2>
          <p className="mt-1 text-xs text-muted">Isi sesuai dokumen kependudukan pemohon.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Nama lengkap pemohon" htmlFor="applicant_name" error={e?.applicant_name} required className="sm:col-span-2">
              <input id="applicant_name" name="applicant_name" defaultValue={data.applicant_name ?? ""} required maxLength={120} placeholder="Nama sesuai KTP" className={inputCls} />
            </Field>
            <Field label="NIK pemohon" htmlFor="applicant_nik" error={e?.applicant_nik} required hint="16 digit angka.">
              <input id="applicant_nik" name="applicant_nik" defaultValue={data.applicant_nik ?? ""} inputMode="numeric" maxLength={16} pattern="[0-9]{16}" required placeholder="3201xxxxxxxxxxxx" className={inputCls} />
            </Field>
            <Field label="Nomor telepon" htmlFor="applicant_phone" error={e?.applicant_phone} required>
              <input id="applicant_phone" name="applicant_phone" defaultValue={data.applicant_phone ?? ""} inputMode="tel" required placeholder="081234567890" className={inputCls} />
            </Field>
            <Field label="Alamat pemohon" htmlFor="applicant_address" error={e?.applicant_address} required className="sm:col-span-2">
              <textarea id="applicant_address" name="applicant_address" defaultValue={data.applicant_address ?? ""} required maxLength={250} rows={2} placeholder="Alamat lengkap pemohon" className={textareaCls} />
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-forest-deep">Detail Surat</h2>
          <p className="mt-1 text-xs text-muted">Pilih jenis surat dan jelaskan keperluan pengajuan.</p>
          <div className="mt-5 grid gap-4">
            <Field label="Jenis surat" htmlFor="type" error={e?.type} required>
              <select key={`type-${data.type ?? "domisili"}`} id="type" name="type" defaultValue={data.type ?? "domisili"} className={selectCls} style={selectStyle}>
                {LETTER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </Field>
            <Field label="Keperluan surat" htmlFor="purpose" error={e?.purpose} required hint="Jelaskan penggunaan surat, minimal 10 karakter.">
              <textarea id="purpose" name="purpose" defaultValue={data.purpose ?? ""} required minLength={10} maxLength={500} rows={3} placeholder="Contoh: Persyaratan pembuatan rekening bank untuk keperluan kerja." className={textareaCls} />
            </Field>
            <Field label="Catatan tambahan" htmlFor="notes" error={e?.notes} hint="Opsional, maksimal 500 karakter.">
              <textarea id="notes" name="notes" defaultValue={data.notes ?? ""} maxLength={500} rows={2} placeholder="Informasi tambahan untuk petugas" className={textareaCls} />
            </Field>
          </div>
        </Card>
      </div>

      <aside className="space-y-5 xl:sticky xl:top-24">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold text-forest-deep">Kirim Pengajuan</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">Pengajuan akan masuk dengan status <strong className="text-ink">Diajukan</strong> dan mendapat kode tiket otomatis.</p>
          <ol className="mt-4 space-y-2.5">
            {["Petugas memverifikasi data pemohon.", "Admin menyetujui atau menolak pengajuan.", "Surat resmi dapat dicetak dalam format PDF setelah disetujui."].map((step, i) => (
              <li key={step} className="flex gap-2.5 text-xs leading-relaxed text-muted">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mist text-[10px] font-bold text-moss">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-col gap-2">
            <SubmitButton className="w-full py-2.5" pendingText="Mengirim pengajuan…" icon={<Send size={16} />}>Kirim Pengajuan Surat</SubmitButton>
            <Link href="/dashboard/surat" className="inline-flex w-full items-center justify-center rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">Batal</Link>
          </div>
        </Card>
        <Card className="flex items-start gap-3 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mist text-moss"><FilePlus2 size={17} /></span>
          <p className="text-[11px] leading-relaxed text-muted">Seluruh isian surat (nama, NIK, alamat, keperluan) dienkripsi AES-256-GCM sebelum disimpan ke database.</p>
        </Card>
      </aside>
    </form>
  );
}
