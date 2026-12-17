import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, MapPinned } from "lucide-react";
import { AssetMapLoader } from "@/components/AssetMapLoader";
import { Card, PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";

export default function AssetMapPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AssetMapPageContent />
    </Suspense>
  );
}

async function AssetMapPageContent() {
  await requirePermission("assets.view");
  return (
    <div>
      <PageHeader
        eyebrow="Peta Aset Desa"
        title="Sebaran Lokasi Aset"
        description="Lihat posisi seluruh aset desa berdasarkan koordinat yang tercatat. Marker dikelompokkan otomatis dan dapat difilter menurut kategori serta kondisi."
        actions={
          <>
            <Link href="/dashboard/aset" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"><ArrowLeft size={16} /> Daftar Aset</Link>
            <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-3.5 py-2 text-xs font-semibold text-ink"><MapPinned size={15} className="text-moss" /> OpenStreetMap · Leaflet</span>
          </>
        }
      />
      <Suspense fallback={<div className="h-[58svh] min-h-[320px] animate-pulse rounded-[1.25rem] border border-line bg-[#e9eee8] sm:h-[62vh] sm:min-h-[400px] md:h-[68vh] md:min-h-[460px]" />}>
        <AssetMapLoader />
      </Suspense>
      <Card className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-[11px] text-muted">
        <span className="font-semibold text-ink">Keterangan warna:</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2f6b54]" /> Baik</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#d9a53a]" /> Rusak Ringan</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-clay" /> Rusak Berat</span>
        <span className="sm:ml-auto">Ukuran titik mengikuti jumlah aset · © OpenStreetMap contributors</span>
      </Card>
    </div>
  );
}
