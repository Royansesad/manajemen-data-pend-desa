import { Suspense } from "react";
import Link from "next/link";
import { ExternalLink, Newspaper, Pencil, Plus, RotateCcw, Search } from "lucide-react";
import { DeleteForm } from "@/components/action-forms";
import {
  Alert, Badge, Card, EmptyState, PageHeader, PageSkeleton, Pagination, inputCls, selectCls, selectStyle, statusTone,
} from "@/components/ui";
import { deleteNews } from "@/lib/actions/news";
import { requirePermission } from "@/lib/auth";
import { can, NEWS_CATEGORIES, NEWS_STATUSES, NEWS_STATUS_LABELS } from "@/lib/constants";
import { listNewsAdmin } from "@/lib/data/news";
import { firstParam, formatNumber, formatShortDate } from "@/lib/format";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function NewsAdminPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewsAdminContent searchParams={searchParams} />
    </Suspense>
  );
}

const MESSAGES: Record<string, string> = {
  ditambahkan: "Berita berhasil disimpan.",
  diperbarui: "Perubahan berita berhasil disimpan.",
  dihapus: "Berita beserta gambar sampulnya berhasil dihapus.",
};

async function NewsAdminContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const user = await requirePermission("news.view");
  const q = firstParam(sp.q).slice(0, 100);
  const status = firstParam(sp.status);
  const category = firstParam(sp.category);
  const requestedPage = Number.parseInt(firstParam(sp.page) || "1", 10) || 1;

  const result = await listNewsAdmin({ q, status, category, page: requestedPage, perPage: 9 });
  const hasFilter = Boolean(q || status || category);
  const pesan = firstParam(sp.pesan);
  const canPublish = can(user.role, "news.publish");

  return (
    <div>
      <PageHeader
        eyebrow="Informasi Publik"
        title="Berita & Informasi Desa"
        description="Tulis berita, unggah gambar sampul terenkripsi, atur kategori, dan publikasikan pengumuman untuk warga."
        actions={
          <>
            <Link href="/berita" target="_blank" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
              <ExternalLink size={15} className="text-moss" /> Portal Publik
            </Link>
            {can(user.role, "news.create") ? (
              <Link href="/dashboard/berita/baru" className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)] transition hover:bg-forest-deep">
                <Plus size={16} /> Tulis Berita
              </Link>
            ) : null}
          </>
        }
      />

      {pesan && MESSAGES[pesan] ? <Alert tone="success" className="mb-5">{MESSAGES[pesan]}</Alert> : null}

      <Card className="mb-5 p-4 sm:p-5">
        <form method="get" action="/dashboard/berita" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_auto]">
          <div className="relative sm:col-span-2 xl:col-span-1">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Cari judul atau ringkasan berita…" className={`${inputCls} pl-10`} aria-label="Cari berita" />
          </div>
          <select name="status" defaultValue={status} className={selectCls} style={selectStyle} aria-label="Filter status">
            <option value="">Semua status</option>
            {NEWS_STATUSES.map((s) => <option key={s} value={s}>{NEWS_STATUS_LABELS[s]}</option>)}
          </select>
          <select name="category" defaultValue={category} className={selectCls} style={selectStyle} aria-label="Filter kategori">
            <option value="">Semua kategori</option>
            {NEWS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="flex items-center gap-2 sm:col-span-2 xl:col-span-1">
            <button type="submit" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white transition hover:bg-forest-deep xl:h-[2.45rem] xl:flex-none"><Search size={15} /> Cari</button>
            {hasFilter ? (
              <Link href="/dashboard/berita" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-paper text-muted transition hover:bg-mist hover:text-ink xl:h-[2.45rem] xl:w-[2.45rem]" aria-label="Reset filter" title="Reset filter"><RotateCcw size={15} /></Link>
            ) : null}
          </div>
        </form>
      </Card>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span><span className="font-semibold text-ink">{formatNumber(result.total)}</span> berita ditemukan</span>
        <span>Halaman {result.page} dari {result.totalPages}</span>
      </div>

      {result.searchTooShort ? (
        <Card><EmptyState title="Kata kunci terlalu pendek" description="Gunakan minimal 3 karakter untuk mencari judul berita." action={<Link href="/dashboard/berita" className="text-sm font-semibold text-moss hover:underline">Tampilkan semua berita</Link>} /></Card>
      ) : result.items.length === 0 ? (
        <Card>
          <EmptyState
            title="Belum ada berita"
            description={hasFilter ? "Tidak ada berita yang cocok dengan filter. Coba reset filter." : "Mulai tulis berita atau pengumuman pertama untuk warga desa."}
            action={hasFilter ? <Link href="/dashboard/berita" className="text-sm font-semibold text-moss hover:underline">Reset filter</Link> : can(user.role, "news.create") ? <Link href="/dashboard/berita/baru" className="text-sm font-semibold text-moss hover:underline">Tulis berita pertama</Link> : undefined}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {result.items.map((n) => {
            const locked = !canPublish && n.status === "published";
            const postHref = n.status === "published" ? `/berita/${n.id}` : `/dashboard/berita/${n.id}/edit`;
            const postTarget = n.status === "published" ? "_blank" : undefined;
            return (
              <Card key={n.id} className="flex flex-col overflow-hidden">
                <Link
                  href={postHref}
                  target={postTarget}
                  rel={postTarget ? "noopener noreferrer" : undefined}
                  className="group relative block h-44 overflow-hidden bg-mist focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-moss"
                  aria-label={n.status === "published" ? `Buka berita ${n.title}` : `Buka draf ${n.title}`}
                >
                  {n.coverMediaId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/media/${n.coverMediaId}`} alt="" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" loading="lazy" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#e8eee6,#f5f1e7)] text-moss"><Newspaper size={30} strokeWidth={1.5} /></div>
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <Badge tone="lime" className="shadow-sm">{n.category}</Badge>
                    {n.isPinned ? <Badge tone="amber" className="shadow-sm">Disematkan</Badge> : null}
                  </div>
                  <div className="absolute right-3 top-3"><Badge tone={statusTone(n.status)} className="shadow-sm">{n.statusLabel}</Badge></div>
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="line-clamp-2 font-display text-lg font-semibold leading-snug text-forest-deep">
                    <Link
                      href={postHref}
                      target={postTarget}
                      rel={postTarget ? "noopener noreferrer" : undefined}
                      className="transition-colors hover:text-moss focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-moss"
                    >
                      {n.title}
                    </Link>
                  </h2>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{n.excerpt}</p>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-[11px] text-muted">
                    <span className="truncate">{n.authorName}</span>
                    <span className="shrink-0">{formatShortDate(n.publishedAt ?? n.createdAt)}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {n.status === "published" ? (
                      <Link href={postHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-muted transition hover:bg-mist hover:text-ink"><ExternalLink size={14} /> Lihat</Link>
                    ) : null}
                    {!locked ? (
                      <Link href={`/dashboard/berita/${n.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-moss transition hover:bg-mist"><Pencil size={13} /> Ubah</Link>
                    ) : (
                      <span className="text-[10.5px] text-muted">Terbit · hanya admin dapat mengubah</span>
                    )}
                    {can(user.role, "news.delete") ? (
                      <span className="ml-auto"><DeleteForm action={deleteNews.bind(null, n.id)} confirmMessage={`Hapus berita "${n.title}"? Gambar sampul juga akan dihapus.`} label={`Hapus ${n.title}`} compact /></span>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {result.totalPages > 1 ? (
        <div className="surface mt-5 overflow-hidden">
          <Pagination basePath="/dashboard/berita" params={{ q, status, category }} page={result.page} totalPages={result.totalPages} total={result.total} itemLabel="berita" />
        </div>
      ) : null}
    </div>
  );
}
