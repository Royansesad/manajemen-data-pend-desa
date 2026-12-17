"use client";

import { useActionState, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Boxes, MapPin, Save } from "lucide-react";
import { SubmitButton } from "@/components/action-forms";
import { Alert, Card, Field, inputCls, selectCls, selectStyle, textareaCls } from "@/components/ui";
import { createAsset, updateAsset } from "@/lib/actions/assets";
import { ASSET_CATEGORIES, ASSET_CONDITIONS, ASSET_UNITS, VILLAGE_CENTER } from "@/lib/constants";
import type { AssetInput } from "@/lib/validation";

const LocationPicker = dynamic(() => import("./LeafletLocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-2xl border border-line bg-[#e9eee8] text-xs font-medium text-muted">Memuat peta pemilih lokasi…</div>
  ),
});

const EMPTY: AssetInput = {
  code: "", name: "", category: "Tanah", condition: "baik", quantity: 1, unit: "Unit",
  location_name: "", latitude: VILLAGE_CENTER.lat, longitude: VILLAGE_CENTER.lng, acquisition_date: "", notes: "",
};

export function AssetForm({ mode, id, initial }: { mode: "create" | "edit"; id?: string; initial?: AssetInput }) {
  const base = initial ?? EMPTY;
  const action = mode === "edit" && id ? updateAsset.bind(null, id) : createAsset;
  const [state, formAction] = useActionState(action, undefined);
  const data: AssetInput = state?.values ? ({ ...base, ...state.values } as AssetInput) : base;
  const [coords, setCoords] = useState({ lat: base.latitude, lng: base.longitude });
  const e = state?.errors;

  return (
    <form action={formAction} className="grid items-start gap-5 xl:grid-cols-[1fr_21rem]">
      <div className="space-y-5">
        {state?.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><Boxes size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Identitas Aset</h2>
              <p className="text-xs text-muted">Kode aset dibuat otomatis berdasarkan kategori dan nomor urut.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Kode aset" htmlFor="code" error={e?.code} required={mode === "edit"} hint={mode === "create" ? "Kode akan ditetapkan saat aset disimpan." : "Kode aset tidak dapat diubah."}>
              <input
                id="code"
                name={mode === "edit" ? "code" : undefined}
                value={mode === "edit" ? data.code : "AST-XXX-####"}
                readOnly
                maxLength={30}
                className={`${inputCls} bg-mist font-mono uppercase`}
              />
            </Field>
            <Field label="Nama aset" htmlFor="name" error={e?.name} required className="sm:col-span-1 lg:col-span-3">
              <input id="name" name="name" defaultValue={data.name} required maxLength={120} placeholder="Nama atau jenis aset" className={inputCls} />
            </Field>
            <Field label="Kategori" htmlFor="category" error={e?.category} required className="sm:col-span-2">
              <select key={`category-${data.category}`} id="category" name="category" defaultValue={data.category} className={selectCls} style={selectStyle}>
                {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Kondisi" htmlFor="condition" error={e?.condition} required className="sm:col-span-2">
              <select key={`condition-${data.condition}`} id="condition" name="condition" defaultValue={data.condition} className={selectCls} style={selectStyle}>
                {ASSET_CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Jumlah" htmlFor="quantity" error={e?.quantity} required>
              <input id="quantity" name="quantity" type="number" min={1} max={1000000} step={1} defaultValue={data.quantity} required className={inputCls} />
            </Field>
            <Field label="Satuan" htmlFor="unit" error={e?.unit} required>
              <select key={`unit-${data.unit}`} id="unit" name="unit" defaultValue={data.unit} className={selectCls} style={selectStyle}>
                {ASSET_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </Field>
            <Field label="Tanggal perolehan" htmlFor="acquisition_date" error={e?.acquisition_date} hint="Opsional, format DD-MM-YYYY.">
              <input id="acquisition_date" name="acquisition_date" defaultValue={data.acquisition_date} pattern="\d{2}-\d{2}-\d{4}" placeholder="17-08-2020" className={inputCls} />
            </Field>
            <Field label="Catatan" htmlFor="notes" error={e?.notes} className="sm:col-span-2 lg:col-span-4">
              <textarea id="notes" name="notes" defaultValue={data.notes} maxLength={500} rows={3} placeholder="Kondisi khusus, sumber perolehan, atau keterangan lain" className={textareaCls} />
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><MapPin size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Lokasi Aset</h2>
              <p className="text-xs text-muted">Tentukan lokasi aset di peta untuk ditampilkan pada Peta Aset Desa.</p>
            </div>
          </div>
          <div className="grid gap-4">
            <Field label="Nama lokasi / alamat aset" htmlFor="location_name" error={e?.location_name} required>
              <input id="location_name" name="location_name" defaultValue={data.location_name} required maxLength={160} placeholder="Contoh: Balai Desa Sukamaju, Dusun Sukamaju" className={inputCls} />
            </Field>
            <LocationPicker lat={coords.lat} lng={coords.lng} onChange={setCoords} />
            <div className="grid gap-4 sm:grid-cols-2 lg:max-w-md">
              <Field label="Latitude" htmlFor="latitude" error={e?.latitude} required>
                <input
                  id="latitude" name="latitude" type="number" step="0.000001" min={-90} max={90} required value={coords.lat}
                  onChange={(ev) => setCoords((c) => ({ ...c, lat: ev.target.value === "" ? c.lat : Number(ev.target.value) }))}
                  className={inputCls}
                />
              </Field>
              <Field label="Longitude" htmlFor="longitude" error={e?.longitude} required>
                <input
                  id="longitude" name="longitude" type="number" step="0.000001" min={-180} max={180} required value={coords.lng}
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
          <h2 className="font-display text-lg font-semibold text-forest-deep">{mode === "create" ? "Simpan Aset Baru" : "Simpan Perubahan"}</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Setiap penambahan dan perubahan aset otomatis tercatat dalam riwayat perubahan data.
          </p>
          <div className="mt-4 rounded-xl bg-[#f7f5ef] p-3 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Catatan:</span> koordinat disimpan untuk peta, sedangkan nama, kategori, lokasi, dan catatan aset dienkripsi AES-256-GCM.
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <SubmitButton className="w-full py-2.5" pendingText="Menyimpan aset…" icon={<Save size={16} />}>{mode === "create" ? "Simpan Data Aset" : "Simpan Perubahan"}</SubmitButton>
            <Link href={mode === "edit" && id ? `/dashboard/aset/${id}` : "/dashboard/aset"} className="inline-flex w-full items-center justify-center rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">Batal</Link>
          </div>
        </Card>
      </aside>
    </form>
  );
}
