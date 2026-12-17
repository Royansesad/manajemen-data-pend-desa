import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Newspaper, UserRound } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { Badge, PageSkeleton } from "@/components/ui";
import { VILLAGE_NAME } from "@/lib/constants";
import { getPublicNewsById, listPublicNews } from "@/lib/data/news";
import { isUuid } from "@/lib/db";
import { formatDate, formatShortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Berita Desa" };

type Params = Promise<{ id: string }>;

export default function PublicNewsDetailPage({ params }: { params: Params }) {
  return (
    <div className="min-h-dvh bg-bone">
      <PublicHeader />
      <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-10 sm:px-6"><PageSkeleton /></div>}>
        <PublicNewsDetailContent params={params} />
      </Suspense>
      <PublicFooter />
    </div>
  );
}

async function PublicNewsDetailContent({ params }: { params: Params }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const news = await getPublicNewsById(id);
  if (!news) notFound();
  const others = (await listPublicNews({ page: 1, perPage: 4 })).items.filter((n) => n.id !== news.id).slice(0, 3);
  const paragraphs = news.content.split(/\n+/).map((p) => p.trim()).filter(Boolean);

  return (
    <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
      <Link href="/berita" className="inline-flex items-center gap-1.5 text-xs font-semibold text-moss hover:underline"><ArrowLeft size={14} /> Kembali ke semua berita</Link>

      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[1fr_19rem]">
        <article className="surface overflow-hidden">
          {news.coverMediaId ? (
            <div className="relative h-64 overflow-hidden bg-mist sm:h-[22rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/media/${news.coverMediaId}`} alt={news.title} className="h-full w-full object-cover" />
            </div>
          ) : null}
          <div className="p-5 sm:p-10">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="lime">{news.category}</Badge>
              {news.isPinned ? <Badge tone="amber">Pengumuman Utama</Badge> : null}
            </div>
            <h1 className="mt-4 break-words font-display text-[1.6rem] font-semibold leading-[1.1] tracking-[-0.025em] text-forest-deep min-[400px]:text-[2rem] sm:text-[2.6rem]">{news.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-line pb-6 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5"><UserRound size={13} className="text-moss" /> {news.authorName}</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} className="text-moss" /> {formatDate(news.publishedAt, true)}</span>
            </div>
            {news.excerpt ? <p className="mt-6 border-l-[3px] border-lime pl-4 text-[15px] font-medium leading-relaxed text-forest-deep">{news.excerpt}</p> : null}
            <div className="mt-6 space-y-5 text-[15px] leading-[1.85] text-[#2c3a33]">
              {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="mt-8 rounded-2xl bg-[#f7f5ef] p-4 text-xs leading-relaxed text-muted">
              Informasi ini diterbitkan oleh Pemerintah {VILLAGE_NAME}. Untuk pertanyaan lebih lanjut, hubungi kantor desa pada hari kerja pukul 08.00–15.00 WIB.
            </div>
          </div>
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <div className="surface p-5">
            <h2 className="font-display text-lg font-semibold text-forest-deep">Berita Lainnya</h2>
            <div className="mt-4 space-y-3.5">
              {others.length === 0 ? (
                <p className="text-xs text-muted">Belum ada berita lain.</p>
              ) : others.map((n) => (
                <Link key={n.id} href={`/berita/${n.id}`} className="group flex gap-3">
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-mist">
                    {n.coverMediaId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/media/${n.coverMediaId}`} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-moss"><Newspaper size={18} /></span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-moss">{n.category} · {formatShortDate(n.publishedAt)}</p>
                    <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug text-ink group-hover:text-moss">{n.title}</p>
                  </div>
                </Link>
              ))}
            </div>
            <Link href="/berita" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-moss hover:underline">Semua berita <ArrowRight size={13} /></Link>
          </div>

          <div className="hero-grain rounded-[1.25rem] p-5 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-lime">Perangkat Desa</p>
            <h3 className="mt-2 font-display text-xl font-semibold leading-snug">Butuh mengelola layanan warga?</h3>
            <p className="mt-2 text-xs leading-relaxed text-white/65">Masuk ke ruang kerja untuk mengelola penduduk, surat, aset, dan berita desa.</p>
            <Link href="/login" className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-lime px-4 py-2.5 text-xs font-bold text-forest-deep transition hover:bg-[#cbe95a]">Masuk Ruang Kerja <ArrowRight size={14} /></Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
