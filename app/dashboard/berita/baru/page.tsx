import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NewsForm } from "@/components/NewsForm";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/constants";

export default function NewNewsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewNewsContent />
    </Suspense>
  );
}

async function NewNewsContent() {
  const user = await requirePermission("news.create");
  return (
    <div>
      <PageHeader
        eyebrow="Berita & Informasi"
        title="Tulis Berita Baru"
        description="Susun informasi atau pengumuman desa. Tambahkan gambar sampul agar tampilan portal publik lebih menarik."
        actions={<Link href="/dashboard/berita" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"><ArrowLeft size={16} /> Kembali</Link>}
      />
      <NewsForm mode="create" canPublish={can(user.role, "news.publish")} />
    </div>
  );
}
