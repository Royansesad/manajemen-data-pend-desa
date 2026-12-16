import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft, Boxes, CalendarDays, History, MapPin, Pencil, PlusCircle, RefreshCw, StickyNote, Trash2,
} from "lucide-react";
import { DeleteForm } from "@/components/action-forms";
import { Alert, Badge, Card, PageHeader, PageSkeleton, statusTone } from "@/components/ui";
import { deleteAsset } from "@/lib/actions/assets";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getAssetById, getAssetHistory } from "@/lib/data/assets";
import { isUuid } from "@/lib/db";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AssetDetailPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AssetDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line/70 bg-[#fffcf6] p-3.5">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted">{label}</p>
      <p className="mt-1 break-words text-[13.5px] font-medium leading-relaxed text-ink">{value || "—"}</p>
    </div>
  );
}

const ACTION_META: Record<string, { label: string; tone: "green" | "blue" | "red"; icon: typeof PlusCircle }> = {
  create: { label: "Aset ditambahkan", tone: "green", icon: PlusCircle },
  update: { label: "Data diperbarui", tone: "blue", icon: RefreshCw },
  delete: { label: "Aset dihapus", tone: "red", icon: Trash2 },
};

async function AssetDetailContent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requirePermission("assets.view");
  if (!isUuid(id)) notFound();
  const [asset, history] = await Promise.all([getAssetById(id), getAssetHistory(id)]);
  if (!asset) notFound();
  const pesan = typeof sp.pesan === "string" ? sp.pesan : "";

  return (
    <div>
      <PageHeader
        eyebrow="Detail Aset Desa"
        title={asset.name}
        description={`Kode ${asset.code} · Terakhir diperbarui ${formatDate(asset.updatedAt, true)}`}
        actions={
          <>
            <Link href="/dashboard/aset" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"><ArrowLeft size={16} /> Kembali</Link>
            {can(user.role, "assets.edit") ? (
              <Link href={`/dashboard/aset/${asset.id}/edit`} className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-deep"><Pencil size={15} /> Ubah Data</Link>
            ) : null}
            {can(user.role, "assets.delete") ? (
              <DeleteForm action={deleteAsset.bind(null, asset.id)} confirmMessage={`Hapus aset "${asset.name}"? Riwayat penghapusan tetap tersimpan.`} label="Hapus" />
            ) : null}
          </>
        }
      />
      {pesan === "diperbarui" ? <Alert tone="success" className="mb-5">Perubahan data aset berhasil disimpan ke riwayat.</Alert> : null}

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_21rem]">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><Boxes size={17} /></span>
              <div>
                <h2 className="font-display text-lg font-semibold text-forest-deep">Informasi Aset</h2>
                <p className="text-xs text-muted">Identitas, jumlah, kondisi, dan lokasi aset</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Info label="Kode aset" value={asset.code} />
              <Info label="Kategori" value={asset.category} />
              <Info label="Jumlah" value={`${formatNumber(asset.quantity)} ${asset.unit}`} />
              <Info label="Kondisi" value={asset.conditionLabel} />
              <Info label="Tanggal perolehan" value={asset.acquisitionDate || "—"} />
              <Info label="Koordinat" value={`${asset.latitude.toFixed(6)}, ${asset.longitude.toFixed(6)}`} />
              <div className="sm:col-span-2"><Info label="Lokasi aset" value={asset.locationName} /></div>
              <div className="sm:col-span-2"><Info label="Catatan" value={asset.notes || "—"} /></div>
              <Info label="Dicatat oleh" value={asset.createdBy || "—"} />
              <Info label="Diperbarui oleh" value={asset.updatedBy || "—"} />
            </div>
            <Link href="/dashboard/aset/peta" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-mist px-4 py-2.5 text-sm font-semibold text-forest transition hover:bg-sage">
              <MapPin size={15} /> Buka Peta Aset Desa
            </Link>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><History size={17} /></span>
                <div>
                  <h2 className="font-display text-lg font-semibold text-forest-deep">Riwayat Perubahan Data</h2>
                  <p className="text-xs text-muted">{history.length} catatan perubahan tersimpan terenkripsi</p>
                </div>
              </div>
            </div>
            {history.length === 0 ? (
              <p className="rounded-xl bg-[#f7f5ef] p-4 text-xs text-muted">Belum ada riwayat perubahan untuk aset ini.</p>
            ) : (
              <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-line">
                {history.map((h) => {
                  const meta = ACTION_META[h.action] ?? ACTION_META.update;
                  const Icon = meta.icon;
                  return (
                    <li key={h.id} className="relative flex gap-3.5">
                      <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-moss"><Icon size={14} /></span>
                      <div className="min-w-0 flex-1 rounded-2xl border border-line/70 bg-[#fffcf6] p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          <span className="text-[11px] text-muted">{formatDateTime(h.createdAt)}</span>
                        </div>
                        <p className="mt-2 text-xs text-muted">Oleh <span className="font-semibold text-ink">{h.actorName || "Sistem"}</span></p>
                        {h.changes.length > 0 ? (
                          <ul className="mt-3 space-y-2">
                            {h.changes.map((c, i) => (
                              <li key={i} className="rounded-xl bg-[#f8f5ee] px-3 py-2 text-[12px] leading-relaxed">
                                <span className="font-semibold text-ink">{c.label}:</span>{" "}
                                {c.oldValue ? <><span className="text-muted line-through decoration-muted/40">{c.oldValue}</span><span className="mx-1.5 text-muted">→</span></> : null}
                                <span className="font-medium text-forest">{c.newValue}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24">
          <Card className="hero-grain p-5 text-white">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime text-forest-deep"><Boxes size={20} /></span>
            <p className="mt-4 font-mono text-[11px] text-white/55">{asset.code}</p>
            <h3 className="mt-1 font-display text-2xl font-semibold leading-tight">{asset.name}</h3>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold">{asset.category}</span>
              <span className="rounded-full bg-lime/20 px-2.5 py-1 text-[11px] font-semibold text-lime">{asset.conditionLabel}</span>
            </div>
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45">Jumlah tercatat</p>
              <p className="mt-1 font-display text-3xl font-semibold leading-none">{formatNumber(asset.quantity)} <span className="font-sans text-sm font-medium text-white/60">{asset.unit}</span></p>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-start gap-2.5">
              <StickyNote size={16} className="mt-0.5 shrink-0 text-moss" />
              <p className="text-[11px] leading-relaxed text-muted">Riwayat perubahan membantu audit aset desa. Catatan perubahan disimpan terenkripsi dan tidak dapat diubah dari antarmuka.</p>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2 text-moss"><CalendarDays size={16} /><h3 className="text-sm font-semibold text-forest-deep">Informasi Pencatatan</h3></div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3"><dt className="text-muted">Dibuat</dt><dd className="text-right font-medium text-ink">{formatDate(asset.createdAt)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Diperbarui</dt><dd className="text-right font-medium text-ink">{formatDate(asset.updatedAt)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Kondisi</dt><dd><Badge tone={statusTone(asset.condition)}>{asset.conditionLabel}</Badge></dd></div>
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
