"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, Newspaper, Pin, Save, X } from "lucide-react";
import { SubmitButton } from "@/components/action-forms";
import { Alert, Card, Field, inputCls, selectCls, selectStyle, textareaCls } from "@/components/ui";
import { createNews, updateNews } from "@/lib/actions/news";
import { NEWS_CATEGORIES } from "@/lib/constants";

export type NewsFormValues = {
  title: string; excerpt: string; content: string; category: string; status: "draft" | "published"; is_pinned: boolean; coverMediaId: string | null;
};

export function NewsForm({ mode, id, initial, canPublish }: { mode: "create" | "edit"; id?: string; initial?: NewsFormValues; canPublish: boolean }) {
  const base: NewsFormValues = initial ?? { title: "", excerpt: "", content: "", category: "Pengumuman", status: "draft", is_pinned: false, coverMediaId: null };
  const action = mode === "edit" && id ? updateNews.bind(null, id) : createNews;
  const [state, formAction] = useActionState(action, undefined);
  const data: NewsFormValues = state?.values ? ({ ...base, ...state.values } as NewsFormValues) : base;
  const isPinned = state?.values ? state.values.is_pinned === "on" : base.is_pinned;
  const [preview, setPreview] = useState<string | null>(null);
  const existingCover = data.coverMediaId;
  const [removeCover, setRemoveCover] = useState(false);
  const [fileLabel, setFileLabel] = useState("");
  const coverFileRef = useRef<File | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const e = state?.errors;

  useEffect(() => {
    if (!state || state.ok) return;
    const input = coverInputRef.current;
    const file = coverFileRef.current;
    if (!input || !file || (input.files && input.files.length > 0)) return;
    try {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
    } catch {
      // Browser tidak mendukung pemulihan berkas; pengguna perlu memilih ulang.
    }
  }, [state]);

  return (
    <form action={formAction} className="grid items-start gap-5 xl:grid-cols-[1fr_21rem]">
      <div className="space-y-5">
        {state?.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><Newspaper size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Isi Berita</h2>
              <p className="text-xs text-muted">Tulis informasi desa dengan jelas dan mudah dipahami warga.</p>
            </div>
          </div>
          <div className="grid gap-4">
            <Field label="Judul berita" htmlFor="title" error={e?.title} required>
              <input id="title" name="title" defaultValue={data.title} required minLength={6} maxLength={160} placeholder="Contoh: Musyawarah Desa Sahkan RKPDes 2027" className={`${inputCls} text-base font-semibold`} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
              <Field label="Kategori informasi" htmlFor="category" error={e?.category} required>
                <select key={`category-${data.category}`} id="category" name="category" defaultValue={data.category} className={selectCls} style={selectStyle}>
                  {NEWS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Ringkasan singkat" htmlFor="excerpt" error={e?.excerpt} hint="Opsional. Jika kosong, dibuat otomatis dari isi berita.">
                <input id="excerpt" name="excerpt" defaultValue={data.excerpt} maxLength={300} placeholder="Satu atau dua kalimat ringkasan" className={inputCls} />
              </Field>
            </div>
            <Field label="Isi berita" htmlFor="content" error={e?.content} required hint="Minimal 50 karakter. Pisahkan paragraf dengan baris kosong.">
              <textarea id="content" name="content" defaultValue={data.content} required minLength={50} maxLength={20000} rows={13} placeholder="Tulis isi berita lengkap di sini…" className={`${textareaCls} min-h-72 leading-7`} />
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><ImagePlus size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Gambar Sampul</h2>
              <p className="text-xs text-muted">Format JPG, PNG, atau WebP. Maksimal 5 MB. Gambar dienkripsi sebelum disimpan.</p>
            </div>
          </div>

          <div className="grid items-start gap-4 sm:grid-cols-[1fr_15rem]">
            <div>
              <Field label="Unggah gambar baru" htmlFor="cover" error={e?.cover} hint="Kosongkan jika tidak ingin mengganti gambar.">
                <input
                  ref={coverInputRef}
                  id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp"
                  onChange={(ev) => {
                    const file = ev.target.files?.[0];
                    coverFileRef.current = file ?? null;
                    if (!file) { setPreview(null); setFileLabel(""); return; }
                    setFileLabel(`${file.name} · ${(file.size / 1024).toFixed(0)} KB`);
                    setPreview(URL.createObjectURL(file));
                    setRemoveCover(false);
                  }}
                  className="block w-full cursor-pointer rounded-xl border border-dashed border-[#cfc7b6] bg-[#faf8f3] p-3 text-xs text-muted file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:border-moss"
                />
              </Field>
              {fileLabel ? <p className="mt-1.5 truncate text-[11px] text-moss">{fileLabel}</p> : null}
              {existingCover && !preview && !removeCover ? (
                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#963c22]">
                  <input type="checkbox" name="remove_cover" checked={removeCover} onChange={(ev) => setRemoveCover(ev.target.checked)} className="h-3.5 w-3.5 accent-[#963c22]" />
                  Hapus gambar sampul saat ini
                </label>
              ) : null}
              {mode === "edit" && removeCover ? <input type="hidden" name="remove_cover" value="on" /> : null}
            </div>

            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-mist">
              {preview ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Pratinjau gambar baru" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => { coverFileRef.current = null; setPreview(null); setFileLabel(""); const input = document.getElementById("cover") as HTMLInputElement | null; if (input) input.value = ""; }} className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-forest-deep/75 text-white hover:bg-forest-deep" aria-label="Batalkan gambar baru"><X size={14} /></button>
                </>
              ) : existingCover && !removeCover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/media/${existingCover}`} alt="Gambar sampul saat ini" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1.5 px-4 text-center text-muted">
                  <ImagePlus size={22} />
                  <span className="text-[11px]">{mode === "create" ? "Belum ada gambar dipilih" : "Tanpa gambar sampul"}</span>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      <aside className="space-y-5 xl:sticky xl:top-24">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold text-forest-deep">Publikasi</h2>
          {canPublish ? (
            <div className="mt-4 space-y-4">
              <Field label="Status berita" htmlFor="status" error={e?.status}>
                <select key={`status-${data.status}`} id="status" name="status" defaultValue={data.status} className={selectCls} style={selectStyle}>
                  <option value="draft">Draf — belum tampil di portal publik</option>
                  <option value="published">Publikasikan — tampil di portal berita</option>
                </select>
              </Field>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-[#faf8f3] p-3">
                <input type="checkbox" name="is_pinned" defaultChecked={isPinned} className="mt-0.5 h-4 w-4 accent-[#10392c]" />
                <span>
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink"><Pin size={13} className="text-clay" /> Sematkan di bagian atas</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">Berita tersemat tampil lebih dulu di portal publik.</span>
                </span>
              </label>
            </div>
          ) : (
            <>
              <input type="hidden" name="status" value="draft" />
              <div className="mt-3 rounded-xl bg-[#fcf1d5] p-3.5 text-xs leading-relaxed text-[#77520b]">
                Peran Petugas hanya dapat menyimpan berita sebagai <strong>draf</strong>. Admin akan meninjau dan mempublikasikannya.
              </div>
            </>
          )}
          <div className="mt-5 rounded-xl bg-[#f7f5ef] p-3 text-[11px] leading-relaxed text-muted">
            Judul, ringkasan, dan isi berita dienkripsi AES-256-GCM. Portal publik mendekripsinya di server hanya untuk berita berstatus terbit.
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <SubmitButton className="w-full py-3 sm:py-2.5" pendingText="Menyimpan berita…" icon={<Save size={16} />}>{mode === "create" ? "Simpan Berita" : "Simpan Perubahan"}</SubmitButton>
            <Link href="/dashboard/berita" className="inline-flex w-full items-center justify-center rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">Batal</Link>
          </div>
        </Card>
      </aside>
    </form>
  );
}
