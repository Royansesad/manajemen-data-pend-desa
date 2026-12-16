import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AssetForm } from "@/components/AssetForm";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";

export default function NewAssetPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewAssetContent />
    </Suspense>
  );
}

async function NewAssetContent() {
  await requirePermission("assets.create");
  return (
    <div>
      <PageHeader
        eyebrow="Manajemen Aset"
        title="Tambah Aset Desa"
        description="Catat identitas aset, jumlah, kondisi, lokasi, dan titik koordinatnya. Riwayat awal akan otomatis tercatat."
        actions={<Link href="/dashboard/aset" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"><ArrowLeft size={16} /> Kembali</Link>}
      />
      <AssetForm mode="create" />
    </div>
  );
}
