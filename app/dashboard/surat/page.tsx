import { Suspense } from "react";
import Link from "next/link";
import { Eye, FilePlus2, FileText, RotateCcw, Search } from "lucide-react";
import {
  Badge, Card, EmptyState, PageHeader, PageSkeleton, Pagination, inputCls, selectCls, selectStyle, statusTone,
} from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { can, LETTER_STATUSES, LETTER_STATUS_LABELS, LETTER_TYPES } from "@/lib/constants";
import { getLetterStats, listLetters } from "@/lib/data/letters";
import { firstParam, formatNumber, formatShortDate, initials } from "@/lib/format";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function LettersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LettersContent searchParams={searchParams} />
    </Suspense>
  );
}

const STATUS_ACCENT: Record<string, string> = {
  diajukan: "bg-sun", diproses: "bg-[#5a8fb0]", disetujui: "bg-[#4a9b6c]", ditolak: "bg-clay",
};

async function LettersContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const user = await requirePermission("letters.view");
  const q = firstParam(sp.q).slice(0, 100);
  const status = firstParam(sp.status);
  const type = firstParam(sp.type);
  const requestedPage = Number.parseInt(firstParam(sp.page) || "1", 10) || 1;

  const [result, stats] = await Promise.all([
    listLetters({ q, status, type, page: requestedPage, perPage: 12 }),
    getLetterStats(),
  ]);
  const hasFilter = Boolean(q || status || type);

  return (
    <div>
      <PageHeader
        eyebrow="Pelayanan Administrasi"
        title="Manajemen Surat"
        description="Ajukan surat keterangan, pantau status, putuskan pengajuan, lalu cetak surat resmi berformat PDF."
        actions={
          can(user.role, "letters.create") ? (
            <Link href="/dashboard/surat/baru" className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)] transition hover:bg-forest-deep">
              <FilePlus2 size={16} /> Ajukan Surat
            </Link>
          ) : null
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Card className="hero-grain p-4 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">Total Surat</p>
          <p className="mt-2 font-display text-3xl font-semibold leading-none">{formatNumber(stats.total)}</p>
          <p className="mt-2 text-[11px] text-white/55">seluruh pengajuan</p>
        </Card>
        {LETTER_STATUSES.map((s) => (
          <Link key={s} href={`/dashboard/surat?status=${s}`} className="surface group p-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-26px_rgba(23,35,29,0.45)]">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{LETTER_STATUS_LABELS[s]}</p>
              <span className={`h-2.5 w-2.5 rounded-full ${STATUS_ACCENT[s]}`} />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold leading-none text-forest-deep">{formatNumber(stats[s])}</p>
            <p className="mt-2 text-[11px] text-muted group-hover:text-moss">{stats.total > 0 ? `${((stats[s] / stats.total) * 100).toFixed(1)}% dari total` : "Belum ada data"}</p>
          </Link>
        ))}
      </div>

      <Card className="mb-5 p-4 sm:p-5">
        <form method="get" action="/dashboard/surat" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1.2fr_auto]">
          <div className="relative sm:col-span-2 xl:col-span-1">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Cari nama pemohon, NIK, atau kode tiket…" className={`${inputCls} pl-10`} aria-label="Cari surat" />
          </div>
          <select name="status" defaultValue={status} className={selectCls} style={selectStyle} aria-label="Filter status">
            <option value="">Semua status</option>
            {LETTER_STATUSES.map((s) => <option key={s} value={s}>{LETTER_STATUS_LABELS[s]}</option>)}
          </select>
          <select name="type" defaultValue={type} className={selectCls} style={selectStyle} aria-label="Filter jenis surat">
            <option value="">Semua jenis surat</option>
            {LETTER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <div className="flex items-center gap-2 sm:col-span-2 xl:col-span-1">
            <button type="submit" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white transition hover:bg-forest-deep xl:h-[2.45rem] xl:flex-none">
              <Search size={15} /> Cari
            </button>
            {hasFilter ? (
              <Link href="/dashboard/surat" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-paper text-muted transition hover:bg-mist hover:text-ink xl:h-[2.45rem] xl:w-[2.45rem]" aria-label="Reset filter" title="Reset filter">
                <RotateCcw size={15} />
              </Link>
            ) : null}
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mist text-moss"><FileText size={16} /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{formatNumber(result.total)} pengajuan surat</p>
              <p className="text-[11px] text-muted">{hasFilter ? "Sesuai pencarian dan filter aktif" : "Diurutkan dari pengajuan terbaru"}</p>
            </div>
          </div>
        </div>

        {result.searchTooShort ? (
          <EmptyState title="Kata kunci terlalu pendek" description="Gunakan minimal 3 karakter. Contoh: nama pemohon, potongan NIK, atau kode tiket SRT-2026." action={<Link href="/dashboard/surat" className="text-sm font-semibold text-moss hover:underline">Tampilkan semua surat</Link>} />
        ) : result.items.length === 0 ? (
          <EmptyState
            title="Belum ada pengajuan surat"
            description={hasFilter ? "Tidak ada surat yang cocok dengan filter. Coba reset filter." : "Pengajuan surat dari petugas akan tampil di sini."}
            action={hasFilter ? <Link href="/dashboard/surat" className="text-sm font-semibold text-moss hover:underline">Reset filter</Link> : can(user.role, "letters.create") ? <Link href="/dashboard/surat/baru" className="text-sm font-semibold text-moss hover:underline">Ajukan surat pertama</Link> : undefined}
          />
        ) : (
          <>
            <div className="divide-y divide-line/70 md:hidden">
              {result.items.map((l) => (
                <div key={l.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-[11px] font-bold text-moss">{initials(l.applicantName)}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/dashboard/surat/${l.id}`} className="min-w-0 truncate font-semibold text-ink hover:text-moss">{l.applicantName}</Link>
                        <Badge tone={statusTone(l.status)} className="shrink-0">{l.statusLabel}</Badge>
                      </div>
                      <p className="mt-0.5 font-mono text-[10.5px] text-muted">{l.ticketCode}</p>
                      <p className="mt-2 text-[13px] font-medium text-ink">{l.typeLabel}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">{l.purpose}</p>
                      <p className="mt-1.5 text-[11px] text-muted">{formatShortDate(l.submittedAt)}</p>
                    </div>
                  </div>
                  <Link href={`/dashboard/surat/${l.id}`} className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-paper text-xs font-semibold text-moss transition hover:bg-mist">
                    <Eye size={14} /> Lihat detail
                  </Link>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[940px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-[#faf8f3] text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <th className="px-5 py-3 sm:px-6">Pemohon / Tiket</th>
                  <th className="px-4 py-3">Jenis Surat</th>
                  <th className="px-4 py-3">Keperluan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-5 py-3 text-right sm:px-6">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {result.items.map((l) => (
                  <tr key={l.id} className="transition hover:bg-[#fbf9f4]">
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mist text-[11px] font-bold text-moss">{initials(l.applicantName)}</span>
                        <div className="min-w-0">
                          <Link href={`/dashboard/surat/${l.id}`} className="block max-w-[13rem] truncate font-semibold text-ink hover:text-moss">{l.applicantName}</Link>
                          <p className="mt-0.5 font-mono text-[10.5px] text-muted">{l.ticketCode}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-ink">{l.typeLabel}</td>
                    <td className="max-w-[15rem] truncate px-4 py-3.5 text-[13px] text-muted">{l.purpose}</td>
                    <td className="px-4 py-3.5"><Badge tone={statusTone(l.status)}>{l.statusLabel}</Badge></td>
                    <td className="px-4 py-3.5 text-[12px] text-muted">{formatShortDate(l.submittedAt)}</td>
                    <td className="px-5 py-3.5 text-right sm:px-6">
                      <Link href={`/dashboard/surat/${l.id}`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-moss transition hover:bg-mist">
                        <Eye size={14} /> Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination basePath="/dashboard/surat" params={{ q, status, type }} page={result.page} totalPages={result.totalPages} total={result.total} itemLabel="surat" />
      </Card>
    </div>
  );
}
