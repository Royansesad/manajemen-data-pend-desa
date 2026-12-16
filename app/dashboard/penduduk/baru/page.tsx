import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ResidentForm } from "@/components/ResidentForm";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";

export default function NewResidentPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewResidentContent />
    </Suspense>
  );
}

async function NewResidentContent() {
  await requirePermission("residents.create");
  return (
    <div>
      <PageHeader
        eyebrow="Data Penduduk"
        title="Tambah Penduduk"
        description="Lengkapi identitas, alamat, dan titik lokasi tempat tinggal. Data akan langsung terenkripsi saat disimpan."
        actions={
          <Link href="/dashboard/penduduk" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
            <ArrowLeft size={16} /> Kembali
          </Link>
        }
      />
      <ResidentForm mode="create" />
    </div>
  );
}
