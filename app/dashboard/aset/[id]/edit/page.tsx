import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AssetForm } from "@/components/AssetForm";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getAssetRawForForm } from "@/lib/data/assets";
import { isUuid } from "@/lib/db";
import type { AssetInput } from "@/lib/validation";

type Params = Promise<{ id: string }>;

export default function EditAssetPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditAssetContent params={params} />
    </Suspense>
  );
}

async function EditAssetContent({ params }: { params: Params }) {
  const { id } = await params;
  await requirePermission("assets.edit");
  if (!isUuid(id)) notFound();
  const raw = await getAssetRawForForm(id);
  if (!raw) notFound();
  const initial: AssetInput = { ...raw, category: raw.category as AssetInput["category"], condition: raw.condition as AssetInput["condition"], unit: raw.unit as AssetInput["unit"] };

  return (
    <div>
      <PageHeader
        eyebrow="Manajemen Aset"
        title="Ubah Data Aset"
        description={`Memperbarui ${initial.name} (${initial.code}). Setiap perubahan field dicatat dalam riwayat.`}
        actions={<Link href={`/dashboard/aset/${id}`} className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"><ArrowLeft size={16} /> Kembali ke detail</Link>}
      />
      <AssetForm mode="edit" id={id} initial={initial} />
    </div>
  );
}
