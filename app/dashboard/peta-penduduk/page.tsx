import { Suspense } from "react";
import { Info, MapPinned, Navigation, ShieldCheck } from "lucide-react";
import { ResidentMapLoader } from "@/components/ResidentMapLoader";
import { ResidentTabs } from "@/components/ResidentTabs";
import { Card, PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";

export default function ResidentMapPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResidentMapPageContent />
    </Suspense>
  );
}

async function ResidentMapPageContent() {
  await requirePermission("residents.view");
  return (
    <div>
      <PageHeader
        eyebrow="Peta Kependudukan"
        title="Peta Lokasi Penduduk"
        description="Setiap penduduk memiliki satu titik koordinat tempat tinggal. Peta mendukung pengelompokan marker (clustering) dan filter sehingga tetap ringan untuk puluhan ribu data."
        actions={
          <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-3.5 py-2 text-xs font-semibold text-ink">
            <MapPinned size={15} className="text-moss" /> OpenStreetMap · Leaflet
          </span>
        }
      />
      <ResidentTabs />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-paper p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mist text-moss"><Navigation size={16} /></span>
          <div>
            <p className="text-[13px] font-semibold text-ink">Satu titik per penduduk</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">Koordinat diambil dari data lokasi pada formulir penduduk.</p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-paper p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mist text-moss"><Info size={16} /></span>
          <div>
            <p className="text-[13px] font-semibold text-ink">Clustering otomatis</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">Marker digabung saat memperkecil peta dan dipecah saat memperbesar.</p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-paper p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mist text-moss"><ShieldCheck size={16} /></span>
          <div>
            <p className="text-[13px] font-semibold text-ink">Data pribadi terlindungi</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">NIK ditampilkan tersamar; data diambil melalui endpoint terautentikasi.</p>
          </div>
        </div>
      </div>

      <Suspense fallback={<div className="h-[58svh] min-h-[320px] animate-pulse rounded-[1.25rem] border border-line bg-[#e9eee8] sm:h-[62vh] sm:min-h-[400px] md:h-[68vh] md:min-h-[460px]" />}>
        <ResidentMapLoader />
      </Suspense>

      <Card className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-[11px] text-muted">
        <span className="font-semibold text-ink">Keterangan warna titik:</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-forest" /> Laki-laki</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-clay" /> Perempuan</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-lime bg-forest" /> Lokasi yang difokuskan</span>
        <span className="sm:ml-auto">Sumber peta: © OpenStreetMap contributors</span>
      </Card>
    </div>
  );
}
