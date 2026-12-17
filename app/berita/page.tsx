import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Newspaper, Pin, Search } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { Badge, EmptyState, PageSkeleton, Pagination } from "@/components/ui";
import { NEWS_CATEGORIES, VILLAGE_NAME } from "@/lib/constants";
import { listPublicNews } from "@/lib/data/news";
import { cn, firstParam, formatNumber, formatShortDate, parsePage } from "@/lib/format";

export const metadata: Metadata = { title: "Berita & Informasi Desa" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function PublicNewsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="min-h-dvh bg-bone">
      <PublicHeader />
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10 sm:px-6"><PageSkeleton /></div>}>
        <PublicNewsContent searchParams={searchParams} />
      </Suspense>
      <PublicFooter />
    </div>
  );
}

async function PublicNewsContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = firstParam(sp.q).slice(0, 100);
  const category = firstParam(sp.category);
  const requestedPage = Number.parseInt(firstParam(sp.page) || "1", 10) || 1;
  const result = await listPublicNews({ q, category, page: requestedPage, perPage: 9 });
  const page = parsePage(sp.page, result.totalPages);
  const [featured, ...rest] = result.items;
  const showFeatured = !q && !category && page === 1 && featured;

  return (
    <main>
      {/* Hero */}
      <section className="px-4 pt-6 sm:px-6">
        <div className="hero-grain relative mx-auto max-w-6xl overflow-hidden rounded-[1.5rem] px-5 py-8 text-white sm:rounded-[1.75rem] sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-4 -top-2 h-36 w-36 rounded-full border border-lime/25" />
          <div className="relative max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-lime">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" /> Portal Informasi Resmi
            </p>
            <h1 className="mt-5 font-display text-[2.1rem] font-semibold leading-[1.04] tracking-[-0.03em] min-[400px]:text-[2.6rem] sm:text-6xl">
              Kabar dari <span className="italic text-lime">Sukamaju.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/70">
              Pengumuman layanan, kegiatan warga, pembangunan, dan informasi kesehatan dari Pemerintah {VILLAGE_NAME} — langsung dari ruang kerja desa.
            </p>
            <form action="/berita" method="get" className="mt-7 flex max-w-md items-center gap-2 rounded-2xl bg-white/10 p-1.5 ring-1 ring-white/15 backdrop-blur">
              <Search size={16} className="ml-2 shrink-0 text-white/50" />
              <input name="q" defaultValue={q} placeholder="Cari berita atau pengumuman…" aria-label="Cari berita" className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-white placeholder:text-white/45 focus:outline-none" />
              {category ? <input type="hidden" name="category" value={category} /> : null}
              <button type="submit" className="shrink-0 rounded-xl bg-lime px-4 py-2.5 text-xs font-bold text-forest-deep transition hover:bg-[#cbe95a]">Cari</button>
            </form>
          </div>
        </div>
      </section>

      {/* Kategori */}
      <section id="daftar-berita" className="mx-auto max-w-6xl px-4 pt-9 sm:px-6">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <Link href="/berita" className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition", !category ? "border-forest bg-forest text-white" : "border-line bg-paper text-ink hover:bg-mist")}>
            Semua
          </Link>
          {NEWS_CATEGORIES.map((c) => (
            <Link key={c} href={`/berita?category=${encodeURIComponent(c)}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition", category === c ? "border-forest bg-forest text-white" : "border-line bg-paper text-ink hover:bg-mist")}>
              {c}
            </Link>
          ))}
        </div>
        <div className="mt-6 mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold text-forest-deep">{q ? `Hasil pencarian “${q}”` : category ? `Kategori ${category}` : "Berita & Pengumuman Terbaru"}</h2>
            <p className="mt-1 text-xs text-muted">{formatNumber(result.total)} berita ditemukan</p>
          </div>
          {(q || category) ? <Link href="/berita" className="text-xs font-semibold text-moss hover:underline">Tampilkan semua berita</Link> : null}
        </div>

        {result.searchTooShort ? (
          <div className="surface"><EmptyState title="Kata kunci terlalu pendek" description="Gunakan minimal 3 karakter untuk mencari berita." action={<Link href="/berita" className="text-sm font-semibold text-moss hover:underline">Kembali ke semua berita</Link>} /></div>
        ) : result.items.length === 0 ? (
          <div className="surface"><EmptyState title="Belum ada berita" description={q || category ? "Tidak ada berita yang cocok. Coba kata kunci atau kategori lain." : "Informasi dan pengumuman desa akan segera hadir di sini."} action={q || category ? <Link href="/berita" className="text-sm font-semibold text-moss hover:underline">Lihat semua berita</Link> : undefined} /></div>
        ) : (
          <>
            {showFeatured ? (
              <Link href={`/berita/${featured.id}`} className="group surface mb-5 grid overflow-hidden md:grid-cols-[1.15fr_1fr]">
                <div className="relative h-56 overflow-hidden bg-mist md:h-full md:min-h-[19rem]">
                  {featured.coverMediaId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/media/${featured.coverMediaId}`} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#e8eee6,#f5f1e7)] text-moss"><Newspaper size={42} strokeWidth={1.3} /></div>
                  )}
                  <div className="absolute left-4 top-4 flex gap-1.5"><Badge tone="lime">{featured.category}</Badge>{featured.isPinned ? <Badge tone="amber"><Pin size={11} /> Utama</Badge> : null}</div>
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-8">
                  <p className="flex items-center gap-2 text-[11px] font-medium text-muted"><CalendarDays size={13} className="text-moss" /> {formatShortDate(featured.publishedAt)} · {featured.authorName}</p>
                  <h3 className="mt-3 font-display text-2xl font-semibold leading-[1.15] tracking-[-0.02em] text-forest-deep transition group-hover:text-moss sm:text-[1.9rem]">{featured.title}</h3>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">{featured.excerpt}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-moss">Baca selengkapnya <ArrowRight size={15} className="transition group-hover:translate-x-0.5" /></span>
                </div>
              </Link>
            ) : null}

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {(showFeatured ? rest : result.items).map((n) => (
                <Link key={n.id} href={`/berita/${n.id}`} className="group surface flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_22px_45px_-28px_rgba(23,35,29,0.5)]">
                  <div className="relative h-44 overflow-hidden bg-mist">
                    {n.coverMediaId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/media/${n.coverMediaId}`} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#e8eee6,#f5f1e7)] text-moss"><Newspaper size={30} strokeWidth={1.4} /></div>
                    )}
                    <div className="absolute left-3 top-3 flex gap-1.5"><Badge tone="lime">{n.category}</Badge>{n.isPinned ? <Badge tone="amber"><Pin size={10} /></Badge> : null}</div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="flex items-center gap-1.5 text-[11px] text-muted"><CalendarDays size={12} className="text-moss" /> {formatShortDate(n.publishedAt)}</p>
                    <h3 className="mt-2 line-clamp-2 font-display text-xl font-semibold leading-snug text-forest-deep transition group-hover:text-moss">{n.title}</h3>
                    <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted">{n.excerpt}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-moss">Baca berita <ArrowRight size={13} className="transition group-hover:translate-x-0.5" /></span>
                  </div>
                </Link>
              ))}
            </div>

            {result.totalPages > 1 ? (
              <div className="surface mt-6 overflow-hidden">
                <Pagination basePath="/berita" params={{ q, category }} page={result.page} totalPages={result.totalPages} total={result.total} itemLabel="berita" />
              </div>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}
