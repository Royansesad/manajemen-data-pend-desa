import { Suspense } from "react";
import Link from "next/link";
import { Eye, MapPinned, PackageOpen, Pencil, Plus, RotateCcw, Search } from "lucide-react";
import { DeleteForm } from "@/components/action-forms";
import {
  Alert, Badge, Card, EmptyState, PageHeader, PageSkeleton, Pagination, inputCls, selectCls, selectStyle, statusTone,
} from "@/components/ui";
import { deleteAsset } from "@/lib/actions/assets";
import { requirePermission } from "@/lib/auth";
import { ASSET_CATEGORIES, ASSET_CONDITIONS, can } from "@/lib/constants";
import { getAssetStats, listAssets } from "@/lib/data/assets";
import { firstParam, formatNumber } from "@/lib/format";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AssetsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AssetsContent searchParams={searchParams} />
    </Suspense>
  );
}

const MESSAGES: Record<string, string> = {
  ditambahkan: "Aset desa baru berhasil dicatat beserta riwayat awalnya.",
  diperbarui: "Perubahan data aset berhasil disimpan ke riwayat.",
  dihapus: "Aset berhasil dihapus. Riwayat penghapusan tetap tersimpan untuk audit.",
};

async function AssetsContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const user = await requirePermission("assets.view");
  const q = firstParam(sp.q).slice(0, 100);
  const category = firstParam(sp.category);
  const condition = firstParam(sp.condition);
  const requestedPage = Number.parseInt(firstParam(sp.page) || "1", 10) || 1;

  const [result, stats] = await Promise.all([
    listAssets({ q, category, condition, page: requestedPage }),
    getAssetStats(),
  ]);
  const hasFilter = Boolean(q || category || condition);
  const pesan = firstParam(sp.pesan);

  return (
    <div>
      <PageHeader
        eyebrow="Kekayaan Desa"
        title="Manajemen Aset Desa"
        description="Catat seluruh barang milik desa, pantau kondisinya, dan lihat sebaran lokasinya di peta interaktif."
        actions={
          <>
            <Link href="/dashboard/aset/peta" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
              <MapPinned size={16} className="text-moss" /> Peta Aset
            </Link>
            {can(user.role, "assets.create") ? (
              <Link href="/dashboard/aset/baru" className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)] transition hover:bg-forest-deep">
                <Plus size={16} /> Tambah Aset
              </Link>
            ) : null}
          </>
        }
      />

      {pesan && MESSAGES[pesan] ? <Alert tone="success" className="mb-5">{MESSAGES[pesan]}</Alert> : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="hero-grain p-4 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">Total Jenis Aset</p>
          <p className="mt-2 font-display text-3xl font-semibold leading-none">{formatNumber(stats.total)}</p>
          <p className="mt-2 text-[11px] text-white/55">{formatNumber(stats.totalQuantity)} unit keseluruhan</p>
        </Card>
        {ASSET_CONDITIONS.map((c) => (
          <Link key={c.value} href={`/dashboard/aset?condition=${c.value}`} className="surface group p-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-26px_rgba(23,35,29,0.45)]">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Kondisi {c.label}</p>
              <span className={`h-2.5 w-2.5 rounded-full ${c.value === "baik" ? "bg-[#4a9b6c]" : c.value === "rusak_ringan" ? "bg-sun" : "bg-clay"}`} />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold leading-none text-forest-deep">{formatNumber(stats.byCondition[c.value]?.count ?? 0)}</p>
            <p className="mt-2 text-[11px] text-muted group-hover:text-moss">{formatNumber(stats.byCondition[c.value]?.quantity ?? 0)} unit</p>
          </Link>
        ))}
      </div>

      <Card className="mb-5 p-4 sm:p-5">
        <form method="get" action="/dashboard/aset" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_auto]">
          <div className="relative sm:col-span-2 xl:col-span-1">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Cari nama, kode, atau lokasi aset…" className={`${inputCls} pl-10`} aria-label="Cari aset" />
          </div>
          <select name="category" defaultValue={category} className={selectCls} style={selectStyle} aria-label="Filter kategori">
            <option value="">Semua kategori</option>
            {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select name="condition" defaultValue={condition} className={selectCls} style={selectStyle} aria-label="Filter kondisi">
            <option value="">Semua kondisi</option>
            {ASSET_CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <div className="flex items-center gap-2 sm:col-span-2 xl:col-span-1">
            <button type="submit" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white transition hover:bg-forest-deep xl:h-[2.45rem] xl:flex-none">
              <Search size={15} /> Cari
            </button>
            {hasFilter ? (
              <Link href="/dashboard/aset" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-paper text-muted transition hover:bg-mist hover:text-ink xl:h-[2.45rem] xl:w-[2.45rem]" aria-label="Reset filter" title="Reset filter">
                <RotateCcw size={15} />
              </Link>
            ) : null}
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mist text-moss"><PackageOpen size={16} /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{formatNumber(result.total)} aset ditemukan</p>
              <p className="text-[11px] text-muted">{hasFilter ? "Sesuai pencarian dan filter aktif" : "Seluruh aset desa yang tercatat"}</p>
            </div>
          </div>
        </div>

        {result.searchTooShort ? (
          <EmptyState title="Kata kunci terlalu pendek" description="Gunakan minimal 3 karakter. Contoh: “Balai” atau “AST-TNH”." action={<Link href="/dashboard/aset" className="text-sm font-semibold text-moss hover:underline">Tampilkan semua aset</Link>} />
        ) : result.items.length === 0 ? (
          <EmptyState
            title="Aset tidak ditemukan"
            description={hasFilter ? "Coba ubah kata kunci atau reset filter." : "Belum ada aset yang dicatat. Tambahkan aset pertama desa."}
            action={hasFilter ? <Link href="/dashboard/aset" className="text-sm font-semibold text-moss hover:underline">Reset filter</Link> : can(user.role, "assets.create") ? <Link href="/dashboard/aset/baru" className="text-sm font-semibold text-moss hover:underline">Tambah aset pertama</Link> : undefined}
          />
        ) : (
          <>
            <div className="divide-y divide-line/70 md:hidden">
              {result.items.map((a) => (
                <div key={a.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/dashboard/aset/${a.id}`} className="block truncate font-semibold text-ink hover:text-moss">{a.name}</Link>
                      <p className="mt-0.5 font-mono text-[10.5px] text-muted">{a.code}</p>
                    </div>
                    <Badge tone={statusTone(a.condition)} className="shrink-0">{a.conditionLabel}</Badge>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Kategori</dt>
                      <dd className="mt-0.5 text-ink">{a.category}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Jumlah</dt>
                      <dd className="mt-0.5 text-ink"><span className="font-semibold">{formatNumber(a.quantity)}</span> <span className="text-muted">{a.unit}</span></dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">Lokasi</dt>
                      <dd className="mt-0.5 break-words text-ink">{a.locationName}</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex items-center justify-end gap-1 border-t border-line/60 pt-2">
                    <Link href={`/dashboard/aset/${a.id}`} title="Lihat detail" aria-label={`Lihat detail ${a.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"><Eye size={16} /></Link>
                    {can(user.role, "assets.edit") ? (
                      <Link href={`/dashboard/aset/${a.id}/edit`} title="Ubah data" aria-label={`Ubah data ${a.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"><Pencil size={15} /></Link>
                    ) : null}
                    {can(user.role, "assets.delete") ? (
                      <DeleteForm action={deleteAsset.bind(null, a.id)} confirmMessage={`Hapus aset "${a.name}" (${a.code})? Riwayat penghapusan tetap tersimpan.`} label={`Hapus ${a.name}`} compact />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-[#faf8f3] text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <th className="px-5 py-3 sm:px-6">Aset</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Jumlah</th>
                  <th className="px-4 py-3">Kondisi</th>
                  <th className="px-4 py-3">Lokasi</th>
                  <th className="px-5 py-3 text-right sm:px-6">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {result.items.map((a) => (
                  <tr key={a.id} className="transition hover:bg-[#fbf9f4]">
                    <td className="px-5 py-3.5 sm:px-6">
                      <Link href={`/dashboard/aset/${a.id}`} className="block max-w-[16rem] truncate font-semibold text-ink hover:text-moss">{a.name}</Link>
                      <p className="mt-0.5 font-mono text-[10.5px] text-muted">{a.code}</p>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-ink">{a.category}</td>
                    <td className="px-4 py-3.5 text-[13px] text-ink"><span className="font-semibold">{formatNumber(a.quantity)}</span> <span className="text-muted">{a.unit}</span></td>
                    <td className="px-4 py-3.5"><Badge tone={statusTone(a.condition)}>{a.conditionLabel}</Badge></td>
                    <td className="max-w-[12rem] truncate px-4 py-3.5 text-[13px] text-muted">{a.locationName}</td>
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/dashboard/aset/${a.id}`} title="Lihat detail" aria-label={`Lihat detail ${a.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"><Eye size={15} /></Link>
                        {can(user.role, "assets.edit") ? (
                          <Link href={`/dashboard/aset/${a.id}/edit`} title="Ubah data" aria-label={`Ubah data ${a.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"><Pencil size={14} /></Link>
                        ) : null}
                        {can(user.role, "assets.delete") ? (
                          <DeleteForm action={deleteAsset.bind(null, a.id)} confirmMessage={`Hapus aset "${a.name}" (${a.code})? Riwayat penghapusan tetap tersimpan.`} label={`Hapus ${a.name}`} compact />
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

        <Pagination basePath="/dashboard/aset" params={{ q, category, condition }} page={result.page} totalPages={result.totalPages} total={result.total} itemLabel="aset" />
      </Card>
    </div>
  );
}
