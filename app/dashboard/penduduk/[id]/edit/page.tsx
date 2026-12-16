import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ResidentForm } from "@/components/ResidentForm";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getResidentRawForForm } from "@/lib/data/residents";
import { isUuid } from "@/lib/db";

type Params = Promise<{ id: string }>;

export default function EditResidentPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditResidentContent params={params} />
    </Suspense>
  );
}

async function EditResidentContent({ params }: { params: Params }) {
  const { id } = await params;
  await requirePermission("residents.edit");
  if (!isUuid(id)) notFound();
  const initial = await getResidentRawForForm(id);
  if (!initial) notFound();

  return (
    <div>
      <PageHeader
        eyebrow="Data Penduduk"
        title="Ubah Data Penduduk"
        description={`Memperbarui data ${initial.name}. Perubahan akan tercatat di jejak audit sistem.`}
        actions={
          <Link href={`/dashboard/penduduk/${id}`} className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
            <ArrowLeft size={16} /> Kembali ke detail
          </Link>
        }
      />
      <ResidentForm mode="edit" id={id} initial={initial} />
    </div>
  );
}
