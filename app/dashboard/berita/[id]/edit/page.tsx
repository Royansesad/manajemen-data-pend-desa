import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { NewsForm, type NewsFormValues } from "@/components/NewsForm";
import { Card, PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getNewsRawForForm } from "@/lib/data/news";
import { isUuid } from "@/lib/db";

type Params = Promise<{ id: string }>;

export default function EditNewsPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditNewsContent params={params} />
    </Suspense>
  );
}

async function EditNewsContent({ params }: { params: Params }) {
  const { id } = await params;
  const user = await requirePermission("news.edit");
  if (!isUuid(id)) notFound();
  const raw = await getNewsRawForForm(id);
  if (!raw) notFound();
  const canPublish = can(user.role, "news.publish");
  const initial: NewsFormValues = {
    title: raw.title, excerpt: raw.excerpt, content: raw.content, category: raw.category,
    status: raw.status, is_pinned: raw.is_pinned, coverMediaId: raw.coverMediaId,
  };
  const locked = !canPublish && raw.status === "published";

  return (
    <div>
      <PageHeader
        eyebrow="Berita & Informasi"
        title="Ubah Berita"
        description={locked ? "Berita ini sudah dipublikasikan." : `Memperbarui "${raw.title}".`}
        actions={<Link href="/dashboard/berita" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"><ArrowLeft size={16} /> Kembali</Link>}
      />
      {locked ? (
        <Card className="mx-auto max-w-xl p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fcf1d5] text-[#77520b]"><LockKeyhole size={22} /></span>
          <h2 className="mt-4 font-display text-xl font-semibold text-forest-deep">Berita sudah dipublikasikan</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Peran Petugas tidak dapat mengubah berita yang sudah terbit. Minta Admin menurunkan status berita menjadi draf terlebih dahulu bila perlu diperbaiki.
          </p>
          <Link href="/dashboard/berita" className="mt-5 inline-flex items-center justify-center rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white">Kembali ke daftar berita</Link>
        </Card>
      ) : (
        <NewsForm mode="edit" id={id} initial={initial} canPublish={canPublish} />
      )}
    </div>
  );
}
