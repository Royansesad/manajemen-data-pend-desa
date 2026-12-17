"use client";

import { useActionState, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { MapPin, Save, UserRound } from "lucide-react";
import { SubmitButton } from "@/components/action-forms";
import { Alert, Card, Field, inputCls, selectCls, selectStyle, textareaCls } from "@/components/ui";
import { createResident, updateResident } from "@/lib/actions/residents";
import {
  BLOOD_TYPES, EDUCATIONS, GENDERS, HAMLETS, MARITAL_STATUSES, OCCUPATIONS, RELIGIONS,
  RESIDENCY_STATUSES, VILLAGE_CENTER,
} from "@/lib/constants";
import type { ResidentInput } from "@/lib/validation";

const LocationPicker = dynamic(() => import("./LeafletLocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-2xl border border-line bg-[#e9eee8] text-xs font-medium text-muted">
      Memuat peta pemilih lokasi…
    </div>
  ),
});

const EMPTY: ResidentInput = {
  nik: "", name: "", family_card: "", gender: "Laki-laki", birth_place: "", birth_date: "",
  religion: "Islam", marital_status: "Belum Kawin", education: "SMA/SMK/Sederajat", occupation: "Petani",
  blood_type: "-", phone: "", email: "", address: "", rt: "001", rw: "001", hamlet: "Dusun Sukamaju",
  postal_code: "16750", residency_status: "Tetap", latitude: VILLAGE_CENTER.lat, longitude: VILLAGE_CENTER.lng,
};

export function ResidentForm({ mode, id, initial }: { mode: "create" | "edit"; id?: string; initial?: ResidentInput }) {
  const base = initial ?? EMPTY;
  const action = mode === "edit" && id ? updateResident.bind(null, id) : createResident;
  const [state, formAction] = useActionState(action, undefined);
  const data: ResidentInput = state?.values ? ({ ...base, ...state.values } as ResidentInput) : base;
  const [coords, setCoords] = useState({ lat: base.latitude, lng: base.longitude });
  const e = state?.errors;

  return (
    <form action={formAction} className="grid items-start gap-5 xl:grid-cols-[1fr_21rem]">
      <div className="space-y-5">
        {state?.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><UserRound size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Identitas Pribadi</h2>
              <p className="text-xs text-muted">Semua kolom disimpan dalam bentuk terenkripsi.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="NIK" htmlFor="nik" error={e?.nik} required hint="16 digit angka sesuai KTP.">
              <input id="nik" name="nik" defaultValue={data.nik} inputMode="numeric" maxLength={16} pattern="[0-9]{16}" required placeholder="3201xxxxxxxxxxxx" className={inputCls} />
            </Field>
            <Field label="Nama lengkap" htmlFor="name" error={e?.name} required className="sm:col-span-2">
              <input id="name" name="name" defaultValue={data.name} maxLength={120} required placeholder="Nama sesuai dokumen kependudukan" className={inputCls} />
            </Field>
            <Field label="Nomor Kartu Keluarga" htmlFor="family_card" error={e?.family_card} required>
              <input id="family_card" name="family_card" defaultValue={data.family_card} inputMode="numeric" maxLength={16} pattern="[0-9]{16}" required placeholder="16 digit nomor KK" className={inputCls} />
            </Field>
            <Field label="Jenis kelamin" htmlFor="gender" error={e?.gender} required>
              <select key={`gender-${data.gender}`} id="gender" name="gender" defaultValue={data.gender} className={selectCls} style={selectStyle}>
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
            <Field label="Golongan darah" htmlFor="blood_type" error={e?.blood_type} required>
              <select key={`blood_type-${data.blood_type}`} id="blood_type" name="blood_type" defaultValue={data.blood_type} className={selectCls} style={selectStyle}>
                {BLOOD_TYPES.map((b) => <option key={b} value={b}>{b === "-" ? "Belum diketahui" : b}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Tempat lahir" htmlFor="birth_place" error={e?.birth_place} required>
              <input id="birth_place" name="birth_place" defaultValue={data.birth_place} required maxLength={80} placeholder="Contoh: Bogor" className={inputCls} />
            </Field>
            <Field label="Tanggal lahir" htmlFor="birth_date" error={e?.birth_date} required hint="Format: DD-MM-YYYY">
              <input id="birth_date" name="birth_date" defaultValue={data.birth_date} required pattern="\d{2}-\d{2}-\d{4}" placeholder="17-08-1990" className={inputCls} />
            </Field>
            <Field label="Agama" htmlFor="religion" error={e?.religion} required>
              <select key={`religion-${data.religion}`} id="religion" name="religion" defaultValue={data.religion} className={selectCls} style={selectStyle}>
                {RELIGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Status perkawinan" htmlFor="marital_status" error={e?.marital_status} required>
              <select key={`marital_status-${data.marital_status}`} id="marital_status" name="marital_status" defaultValue={data.marital_status} className={selectCls} style={selectStyle}>
                {MARITAL_STATUSES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Pendidikan terakhir" htmlFor="education" error={e?.education} required>
              <select key={`education-${data.education}`} id="education" name="education" defaultValue={data.education} className={selectCls} style={selectStyle}>
                {EDUCATIONS.map((ed) => <option key={ed} value={ed}>{ed}</option>)}
              </select>
            </Field>
            <Field label="Pekerjaan" htmlFor="occupation" error={e?.occupation} required>
              <select key={`occupation-${data.occupation}`} id="occupation" name="occupation" defaultValue={data.occupation} className={selectCls} style={selectStyle}>
                {OCCUPATIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Field>
            <Field label="Nomor telepon" htmlFor="phone" error={e?.phone} required>
              <input id="phone" name="phone" defaultValue={data.phone} inputMode="tel" required placeholder="081234567890" className={inputCls} />
            </Field>
            <Field label="Email" htmlFor="email" error={e?.email} className="sm:col-span-2">
              <input id="email" name="email" type="email" defaultValue={data.email} placeholder="Opsional" className={inputCls} />
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><MapPin size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Alamat & Wilayah</h2>
              <p className="text-xs text-muted">Alamat domisili dan lokasi tempat tinggal penduduk.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Alamat lengkap" htmlFor="address" error={e?.address} required className="sm:col-span-2 lg:col-span-4">
              <textarea id="address" name="address" defaultValue={data.address} required maxLength={250} rows={2} placeholder="Nama kampung, jalan, nomor rumah" className={textareaCls} />
            </Field>
            <Field label="RT" htmlFor="rt" error={e?.rt} required>
              <input id="rt" name="rt" defaultValue={data.rt} inputMode="numeric" maxLength={3} pattern="[0-9]{3}" required className={inputCls} />
            </Field>
            <Field label="RW" htmlFor="rw" error={e?.rw} required>
              <input id="rw" name="rw" defaultValue={data.rw} inputMode="numeric" maxLength={3} pattern="[0-9]{3}" required className={inputCls} />
            </Field>
            <Field label="Dusun" htmlFor="hamlet" error={e?.hamlet} required className="sm:col-span-2">
              <select key={`hamlet-${data.hamlet}`} id="hamlet" name="hamlet" defaultValue={data.hamlet} className={selectCls} style={selectStyle}>
                {HAMLETS.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </Field>
            <Field label="Kode pos" htmlFor="postal_code" error={e?.postal_code} required>
              <input id="postal_code" name="postal_code" defaultValue={data.postal_code} inputMode="numeric" maxLength={5} pattern="[0-9]{5}" required className={inputCls} />
            </Field>
            <Field label="Status kependudukan" htmlFor="residency_status" error={e?.residency_status} required>
              <select key={`residency_status-${data.residency_status}`} id="residency_status" name="residency_status" defaultValue={data.residency_status} className={selectCls} style={selectStyle}>
                {RESIDENCY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-ink">Koordinat Lokasi Tempat Tinggal</h3>
                <p className="mt-0.5 text-xs text-muted">Titik ini muncul di Peta Penduduk desa. Klik peta atau geser pin.</p>
              </div>
            </div>
            <LocationPicker lat={coords.lat} lng={coords.lng} onChange={setCoords} />
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:max-w-md">
              <Field label="Latitude" htmlFor="latitude" error={e?.latitude} required>
                <input
                  id="latitude" name="latitude" type="number" step="0.000001" min={-90} max={90} required
                  value={coords.lat}
                  onChange={(ev) => setCoords((c) => ({ ...c, lat: ev.target.value === "" ? c.lat : Number(ev.target.value) }))}
                  className={inputCls}
                />
              </Field>
              <Field label="Longitude" htmlFor="longitude" error={e?.longitude} required>
                <input
                  id="longitude" name="longitude" type="number" step="0.000001" min={-180} max={180} required
                  value={coords.lng}
                  onChange={(ev) => setCoords((c) => ({ ...c, lng: ev.target.value === "" ? c.lng : Number(ev.target.value) }))}
                  className={inputCls}
                />
              </Field>
            </div>
          </div>
        </Card>
      </div>

      <aside className="xl:sticky xl:top-24">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold text-forest-deep">{mode === "create" ? "Simpan Penduduk Baru" : "Simpan Perubahan"}</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Pastikan NIK dan nomor KK sesuai dokumen. NIK yang sama tidak dapat didaftarkan dua kali.
          </p>
          <div className="mt-4 rounded-xl bg-[#f7f5ef] p-3 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Privasi:</span> nama, NIK, KK, alamat, dan seluruh identitas dienkripsi AES-256-GCM sebelum disimpan ke database.
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <SubmitButton className="w-full py-2.5" pendingText="Menyimpan data…" icon={<Save size={16} />}>
              {mode === "create" ? "Simpan Data Penduduk" : "Simpan Perubahan"}
            </SubmitButton>
            <Link href={mode === "edit" && id ? `/dashboard/penduduk/${id}` : "/dashboard/penduduk"} className="inline-flex w-full items-center justify-center rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
              Batal
            </Link>
          </div>
        </Card>
      </aside>
    </form>
  );
}
