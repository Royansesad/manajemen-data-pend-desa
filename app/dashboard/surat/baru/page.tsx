import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LetterForm } from "@/components/LetterForm";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";

export default function NewLetterPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewLetterContent />
    </Suspense>
  );
}

async function NewLetterContent() {
  await requirePermission("letters.create");
  return (
    <div>
      <PageHeader
        eyebrow="Manajemen Surat"
        title="Ajukan Surat Baru"
        description="Buat pengajuan surat keterangan untuk warga. Pengajuan akan mendapat kode tiket dan masuk antrean verifikasi."
        actions={
          <Link href="/dashboard/surat" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
            <ArrowLeft size={16} /> Kembali
          </Link>
        }
      />
      <LetterForm />
    </div>
  );
}
