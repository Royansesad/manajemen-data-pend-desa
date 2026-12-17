import { Suspense } from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, RotateCcw, Search, UsersRound } from "lucide-react";
import { DeleteForm } from "@/components/action-forms";
import { ResidentTabs } from "@/components/ResidentTabs";
import {
  Alert, Badge, Card, EmptyState, PageHeader, PageSkeleton, Pagination, inputCls, selectCls, selectStyle,
} from "@/components/ui";
import { deleteResident } from "@/lib/actions/residents";
import { requirePermission } from "@/lib/auth";
import { can, GENDERS, HAMLETS, RESIDENT_AGE_GROUPS } from "@/lib/constants";
import { getOccupationOptions, listResidents } from "@/lib/data/residents";
import { firstParam, formatNumber, formatShortDate, initials, maskNik } from "@/lib/format";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function ResidentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResidentsContent searchParams={searchParams} />
    </Suspense>
  );
}

const MESSAGES: Record<string, string> = {
  ditambahkan: "Data penduduk baru berhasil disimpan dengan aman.",
  diperbarui: "Perubahan data penduduk berhasil disimpan.",
  dihapus: "Data penduduk berhasil dihapus.",
};

async function ResidentsContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const user = await requirePermission("residents.view");
  const q = firstParam(sp.q).slice(0, 100);
  const gender = firstParam(sp.gender);
  const occupation = firstParam(sp.occupation);
  const age = firstParam(sp.age);
  const hamlet = firstParam(sp.hamlet);
  const requestedPage = Number.parseInt(firstParam(sp.page) || "1", 10) || 1;

  const [result, occupations] = await Promise.all([
    listResidents({ q, gender, occupation, age, hamlet, page: requestedPage, perPage: 12 }),
    getOccupationOptions(),
  ]);
  const filterParams = { q, gender, occupation, age, hamlet };
  const hasFilter = Boolean(q || gender || occupation || age || hamlet);
  const pesan = firstParam(sp.pesan);

  return (
    <div>
      <PageHeader
        eyebrow="Kependudukan"
        title="Data Penduduk"
        description="Kelola identitas warga desa, cari berdasarkan nama atau NIK, dan kelompokkan data sesuai kebutuhan pelayanan."
        actions={
          can(user.role, "residents.create") ? (
            <Link href="/dashboard/penduduk/baru" className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)] transition hover:bg-forest-deep">
              <Plus size={16} /> Tambah Penduduk
            </Link>
          ) : null
        }
      />
      <ResidentTabs />

      {pesan && MESSAGES[pesan] ? <Alert tone="success" className="mb-5">{MESSAGES[pesan]}</Alert> : null}

      <Card className="mb-5 p-4 sm:p-5">
        <form method="get" action="/dashboard/penduduk" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr_1fr_auto]">
          <div className="relative sm:col-span-2 xl:col-span-1 xl:min-w-[15rem]">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Cari nama atau NIK (min. 3 karakter)…" className={`${inputCls} pl-10`} aria-label="Cari penduduk" />
          </div>
          <select name="gender" defaultValue={gender} className={selectCls} style={selectStyle} aria-label="Filter jenis kelamin">
            <option value="">Semua gender</option>
            {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <select name="age" defaultValue={age} className={selectCls} style={selectStyle} aria-label="Filter kelompok usia">
            <option value="">Semua usia</option>
            {RESIDENT_AGE_GROUPS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
          <select name="occupation" defaultValue={occupation} className={selectCls} style={selectStyle} aria-label="Filter pekerjaan">
            <option value="">Semua pekerjaan</option>
            {occupations.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select name="hamlet" defaultValue={hamlet} className={selectCls} style={selectStyle} aria-label="Filter dusun">
            <option value="">Semua dusun</option>
            {HAMLETS.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
          <div className="flex items-center gap-2 sm:col-span-2 xl:col-span-1">
            <button type="submit" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white transition hover:bg-forest-deep xl:h-[2.45rem] xl:flex-none">
              <Search size={15} /> Terapkan
            </button>
            {hasFilter ? (
              <Link href="/dashboard/penduduk" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-paper text-muted transition hover:bg-mist hover:text-ink xl:h-[2.45rem] xl:w-[2.45rem]" aria-label="Reset filter" title="Reset filter">
                <RotateCcw size={15} />
              </Link>
            ) : null}
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mist text-moss"><UsersRound size={16} /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{formatNumber(result.total)} penduduk ditemukan</p>
              <p className="text-[11px] text-muted">{hasFilter ? "Sesuai pencarian dan filter aktif" : "Seluruh data penduduk terdaftar"}</p>
            </div>
          </div>
          <p className="text-[11px] text-muted">Halaman {result.page} · 12 baris per halaman</p>
        </div>

        {result.searchTooShort ? (
          <EmptyState
            title="Kata kunci terlalu pendek"
            description="Gunakan minimal 3 karakter untuk mencari nama atau potongan NIK. Contoh: “Ahmad” atau “3201”."
            action={<Link href="/dashboard/penduduk" className="text-sm font-semibold text-moss hover:underline">Tampilkan semua penduduk</Link>}
          />
        ) : result.items.length === 0 ? (
          <EmptyState
            title="Data penduduk tidak ditemukan"
            description="Coba ubah kata kunci atau reset filter yang aktif."
            action={hasFilter ? <Link href="/dashboard/penduduk" className="text-sm font-semibold text-moss hover:underline">Reset filter</Link> : undefined}
          />
        ) : (
          <>
            <div className="divide-y divide-line/70 md:hidden">
              {result.items.map((r) => (
                <div key={r.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-[11px] font-bold text-moss">{initials(r.name)}</span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/dashboard/penduduk/${r.id}`} className="block truncate font-semibold text-ink hover:text-moss">{r.name}</Link>
                      <p className="mt-0.5 text-[11px] text-muted">NIK {maskNik(r.nik, 4)}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <Badge tone={r.gender === "Laki-laki" ? "green" : "amber"}>{r.gender === "Laki-laki" ? "Laki-laki" : "Perempuan"}</Badge>
                        <span>{r.age} th</span>
                      </div>
                      <p className="mt-1.5 truncate text-xs text-ink">{r.occupation || "—"}</p>
                      <p className="mt-1 text-[11px] text-muted">{r.hamlet} · Terdaftar {formatShortDate(r.createdAt)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-1 border-t border-line/60 pt-2">
                    <Link href={`/dashboard/penduduk/${r.id}`} title="Lihat detail" aria-label={`Lihat detail ${r.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"><Eye size={16} /></Link>
                    {can(user.role, "residents.edit") ? (
                      <Link href={`/dashboard/penduduk/${r.id}/edit`} title="Ubah data" aria-label={`Ubah data ${r.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"><Pencil size={15} /></Link>
                    ) : null}
                    {can(user.role, "residents.delete") ? (
                      <DeleteForm action={deleteResident.bind(null, r.id)} confirmMessage={`Hapus data penduduk "${r.name}"? Tindakan ini tidak dapat dibatalkan.`} label={`Hapus ${r.name}`} compact />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-[#faf8f3] text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <th className="px-5 py-3 sm:px-6">Penduduk</th>
                  <th className="px-4 py-3">Gender / Usia</th>
                  <th className="px-4 py-3">Pekerjaan</th>
                  <th className="px-4 py-3">Dusun</th>
                  <th className="px-4 py-3">Terdaftar</th>
                  <th className="px-5 py-3 text-right sm:px-6">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {result.items.map((r) => (
                  <tr key={r.id} className="group transition hover:bg-[#fbf9f4]">
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mist text-[11px] font-bold text-moss">{initials(r.name)}</span>
                        <div className="min-w-0">
                          <Link href={`/dashboard/penduduk/${r.id}`} className="block truncate font-semibold text-ink hover:text-moss">{r.name}</Link>
                          <p className="mt-0.5 text-[11px] text-muted">NIK {maskNik(r.nik, 4)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={r.gender === "Laki-laki" ? "green" : "amber"}>{r.gender === "Laki-laki" ? "L" : "P"}</Badge>
                      <span className="ml-2 text-xs text-muted">{r.age} th</span>
                    </td>
                    <td className="max-w-[11rem] truncate px-4 py-3.5 text-[13px] text-ink">{r.occupation || "—"}</td>
                    <td className="px-4 py-3.5 text-[13px] text-ink">{r.hamlet.replace("Dusun ", "")}</td>
                    <td className="px-4 py-3.5 text-[12px] text-muted">{formatShortDate(r.createdAt)}</td>
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/dashboard/penduduk/${r.id}`} title="Lihat detail" aria-label={`Lihat detail ${r.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink">
                          <Eye size={15} />
                        </Link>
                        {can(user.role, "residents.edit") ? (
                          <Link href={`/dashboard/penduduk/${r.id}/edit`} title="Ubah data" aria-label={`Ubah data ${r.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink">
                            <Pencil size={14} />
                          </Link>
                        ) : null}
                        {can(user.role, "residents.delete") ? (
                          <DeleteForm action={deleteResident.bind(null, r.id)} confirmMessage={`Hapus data penduduk "${r.name}"? Tindakan ini tidak dapat dibatalkan.`} label={`Hapus ${r.name}`} compact />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination basePath="/dashboard/penduduk" params={filterParams} page={result.page} totalPages={result.totalPages} total={result.total} itemLabel="penduduk" />
      </Card>
    </div>
  );
}
