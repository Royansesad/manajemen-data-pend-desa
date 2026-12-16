import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowUpRight, Building2, CalendarDays, CheckCircle2, FilePlus2, FileText, Home, MapPinned,
  Newspaper, PackageOpen, ShieldAlert, UsersRound,
} from "lucide-react";
import { AgeBarChart, GenderDonut, HorizontalBars } from "@/components/charts";
import { Alert, Badge, Card, EmptyState, PageHeader, PageSkeleton, statusTone } from "@/components/ui";
import { getDashboardData } from "@/lib/data/dashboard";
import { requireUser } from "@/lib/auth";
import { APP_NAME, LETTER_STATUS_LABELS, type LetterStatus } from "@/lib/constants";
import { formatDate, formatNumber, formatShortDate, greeting, initials, truncate } from "@/lib/format";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

const STATUS_DOT: Record<LetterStatus, string> = {
  diajukan: "bg-sun", diproses: "bg-[#5a8fb0]", disetujui: "bg-[#4a9b6c]", ditolak: "bg-clay",
};

function StatCard({
  href, icon: Icon, label, value, suffix, note, primary = false,
}: {
  href: string; icon: typeof UsersRound; label: string; value: string; suffix?: string; note: React.ReactNode; primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-[1.25rem] p-5 transition duration-200 hover:-translate-y-0.5 ${
        primary
          ? "hero-grain text-white shadow-[0_24px_50px_-30px_rgba(16,57,44,0.9)]"
          : "surface hover:shadow-[0_18px_40px_-26px_rgba(23,35,29,0.45)]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${primary ? "bg-lime text-forest-deep" : "bg-mist text-moss"}`}>
          <Icon size={19} strokeWidth={1.9} />
        </span>
        <ArrowUpRight size={16} className={primary ? "text-white/50 transition group-hover:text-lime" : "text-muted/60 transition group-hover:text-moss"} />
      </div>
      <p className={`mt-5 text-[11px] font-bold uppercase tracking-[0.14em] ${primary ? "text-white/60" : "text-muted"}`}>{label}</p>
      <p className={`mt-1 font-display text-[2rem] font-semibold leading-none tracking-[-0.02em] ${primary ? "text-white" : "text-forest-deep"}`}>
        {value}<span className={`ml-1.5 font-sans text-xs font-semibold tracking-normal ${primary ? "text-white/55" : "text-muted"}`}>{suffix}</span>
      </p>
      <div className={`mt-3 text-[12px] leading-relaxed ${primary ? "text-white/65" : "text-muted"}`}>{note}</div>
    </Link>
  );
}

function activityLabel(action: string, entity: string): string {
  const a: Record<string, string> = { create: "menambahkan", update: "memperbarui", delete: "menghapus", login: "masuk ke sistem", logout: "keluar dari sistem", setujui: "menyetujui", tolak: "menolak", proses: "memproses" };
  const e: Record<string, string> = { resident: "data penduduk", letter: "surat", news: "berita", asset: "aset", user: "akun pengguna", auth: "" };
  return `${a[action] ?? action} ${e[entity] ?? entity}`.trim();
}

async function DashboardContent({ searchParams }: { searchParams: SearchParams }) {
  const [sp, user] = await Promise.all([searchParams, requireUser()]);
  const data = await getDashboardData();
  const firstName = user.name.split(" ")[0];
  const { population, letters, assets } = data;
  const approved = letters.byStatus.find((s) => s.status === "disetujui")?.count ?? 0;
  const inProgress = (letters.byStatus.find((s) => s.status === "diajukan")?.count ?? 0) + (letters.byStatus.find((s) => s.status === "diproses")?.count ?? 0);
  const avgFamily = population.kk > 0 ? (population.total / population.kk).toFixed(1) : "0";

  return (
    <div className="space-y-6">
      {sp.akses === "ditolak" ? (
        <Alert tone="error" className="flex items-start gap-2.5">
          <ShieldAlert size={17} className="mt-0.5 shrink-0" />
          <span>Akses ditolak. Peran <strong>{user.role === "petugas" ? "Petugas" : user.role === "admin" ? "Admin" : "Super Admin"}</strong> tidak memiliki izin untuk membuka halaman tersebut.</span>
        </Alert>
      ) : null}

      <PageHeader
        eyebrow="Ikhtisar Desa"
        title={`${greeting()}, ${firstName}.`}
        description={`Ringkasan kependudukan dan pelayanan ${"Desa Sukamaju"} per ${formatDate(new Date())}. Semua angka dihitung langsung dari data terenkripsi.`}
        actions={
          <>
            <Link href="/dashboard/peta-penduduk" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
              <MapPinned size={16} className="text-moss" /> Peta Penduduk
            </Link>
            <Link href="/dashboard/surat/baru" className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)] transition hover:bg-forest-deep">
              <FilePlus2 size={16} /> Ajukan Surat
            </Link>
          </>
        }
      />

      {/* Kartu statistik */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          primary href="/dashboard/penduduk" icon={UsersRound} label="Total Penduduk" value={formatNumber(population.total)} suffix="jiwa"
          note={<><span className="font-semibold text-lime">{formatNumber(population.male)}</span> laki-laki · <span className="font-semibold text-lime">{formatNumber(population.female)}</span> perempuan</>}
        />
        <StatCard
          href="/dashboard/penduduk" icon={Home} label="Kartu Keluarga" value={formatNumber(population.kk)} suffix="KK"
          note={<>Rata-rata <span className="font-semibold text-ink">{avgFamily}</span> anggota per keluarga</>}
        />
        <StatCard
          href="/dashboard/surat" icon={FileText} label="Surat Masuk" value={formatNumber(letters.total)} suffix="surat"
          note={<><span className="font-semibold text-[#1e5a3c]">{formatNumber(approved)}</span> selesai · <span className="font-semibold text-ink">{formatNumber(inProgress)}</span> dalam proses</>}
        />
        <StatCard
          href="/dashboard/aset" icon={PackageOpen} label="Aset Desa" value={formatNumber(assets.total)} suffix="jenis"
          note={<>Total <span className="font-semibold text-ink">{formatNumber(assets.totalQuantity)}</span> unit tercatat di {formatNumber(data.hamlets.length)} dusun</>}
        />
      </div>

      {/* Grafik penduduk */}
      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-forest-deep">Grafik Data Penduduk</h2>
              <p className="mt-1 text-xs text-muted">Sebaran penduduk menurut kelompok usia dan jenis kelamin</p>
            </div>
            <Badge tone="lime"><CalendarDays size={12} /> Tahun {new Date().getFullYear()}</Badge>
          </div>
          <AgeBarChart data={data.ageGender} />
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-4">
            {data.ageGender.map((d) => (
              <div key={d.label}>
                <p className="text-[11px] text-muted">{d.label.replace(/\s*\(.*\)/, "")}</p>
                <p className="mt-0.5 text-sm font-semibold text-forest-deep">{formatNumber(d.male + d.female)} <span className="text-[11px] font-normal text-muted">jiwa</span></p>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid gap-5">
          <Card className="p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="font-display text-xl font-semibold text-forest-deep">Komposisi Jenis Kelamin</h2>
              <p className="mt-1 text-xs text-muted">Perbandingan penduduk laki-laki dan perempuan</p>
            </div>
            <GenderDonut male={population.male} female={population.female} size={158} />
          </Card>
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-forest-deep">Sebaran per Dusun</h2>
                <p className="mt-0.5 text-xs text-muted">Jumlah penduduk di setiap wilayah</p>
              </div>
              <Building2 size={18} className="text-moss" />
            </div>
            <HorizontalBars data={data.hamlets} />
          </Card>
        </div>
      </div>

      {/* Surat & status */}
      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-forest-deep">Surat Terbaru</h2>
              <p className="mt-1 text-xs text-muted">Lima pengajuan terakhir yang masuk ke desa</p>
            </div>
            <Link href="/dashboard/surat" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-moss hover:underline">
              Lihat semua <ArrowUpRight size={13} />
            </Link>
          </div>
          {data.recentLetters.length === 0 ? (
            <EmptyState title="Belum ada surat" description="Pengajuan surat warga akan tampil di sini." />
          ) : (
            <div className="divide-y divide-line/80">
              {data.recentLetters.map((s) => (
                <Link key={s.id} href={`/dashboard/surat/${s.id}`} className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-[#faf7f0] sm:px-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-xs font-bold text-moss">{initials(s.applicantName)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{s.applicantName}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{s.typeLabel} · {truncate(s.purpose, 44)}</p>
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    <Badge tone={statusTone(s.status)}>{s.statusLabel}</Badge>
                    <p className="mt-1 text-[10px] text-muted">{formatShortDate(s.createdAt)}</p>
                  </div>
                  <span className="shrink-0 sm:hidden"><Badge tone={statusTone(s.status)}>{s.statusLabel}</Badge></span>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-forest-deep">Status Surat</h2>
              <p className="mt-1 text-xs text-muted">Ringkasan alur pengajuan surat</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><CheckCircle2 size={18} /></span>
          </div>
          <div className="mb-5 rounded-2xl bg-[#f7f5ef] p-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Tingkat penyelesaian</p>
                <p className="mt-1 font-display text-3xl font-semibold leading-none text-forest-deep">
                  {letters.total > 0 ? Math.round((approved / letters.total) * 100) : 0}<span className="text-lg">%</span>
                </p>
              </div>
              <p className="text-right text-xs text-muted"><span className="font-semibold text-ink">{formatNumber(approved)}</span> dari {formatNumber(letters.total)} surat selesai</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e7e2d7]">
              <div className="h-full rounded-full bg-forest" style={{ width: `${letters.total > 0 ? (approved / letters.total) * 100 : 0}%` }} />
            </div>
          </div>
          <div className="space-y-3.5">
            {letters.byStatus.map((s) => (
              <div key={s.status}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-ink"><span className={`h-2 w-2 rounded-full ${STATUS_DOT[s.status]}`} />{LETTER_STATUS_LABELS[s.status]}</span>
                  <span className="text-xs font-semibold tabular-nums text-ink">{formatNumber(s.count)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#eee9df]">
                  <div className={`h-full rounded-full ${STATUS_DOT[s.status]}`} style={{ width: `${letters.total > 0 ? (s.count / letters.total) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Jenis surat terbanyak</p>
            <div className="flex flex-wrap gap-1.5">
              {letters.byType.map((t) => (
                <span key={t.label} className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-medium text-ink">{t.label.replace("Surat Keterangan ", "").replace("Surat ", "")} · {formatNumber(t.count)}</span>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Berita & aktivitas */}
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-forest-deep">Informasi Terbaru</h2>
              <p className="mt-1 text-xs text-muted">{formatNumber(data.newsPublished)} berita dan pengumuman telah dipublikasikan</p>
            </div>
            <Link href="/dashboard/berita" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-moss hover:underline">
              Kelola berita <ArrowUpRight size={13} />
            </Link>
          </div>
          {data.recentNews.length === 0 ? (
            <EmptyState title="Belum ada berita terbit" description="Publikasikan pengumuman agar warga dapat membacanya di portal berita." />
          ) : (
            <div className="grid gap-3">
              {data.recentNews.map((n) => (
                <Link key={n.id} href={`/berita/${n.id}`} target="_blank" className="group flex gap-3.5 rounded-2xl border border-line/80 bg-[#fffcf6] p-2.5 transition hover:border-moss/40 hover:bg-white">
                  <div className="relative h-[4.2rem] w-24 shrink-0 overflow-hidden rounded-xl bg-mist sm:w-28">
                    {n.coverMediaId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/media/${n.coverMediaId}`} alt="" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-moss"><Newspaper size={20} /></span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 py-0.5">
                    <div className="flex items-center gap-2">
                      <Badge tone="lime">{n.category}</Badge>
                      <span className="text-[10px] text-muted">{formatShortDate(n.publishedAt)}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink group-hover:text-moss">{n.title}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-xl font-semibold text-forest-deep">Aktivitas Terkini</h2>
            <p className="mt-1 text-xs text-muted">Jejak audit tindakan pengguna di ruang kerja</p>
          </div>
          {data.recentActivity.length === 0 ? (
            <EmptyState title="Belum ada aktivitas" description="Aktivitas pengguna akan tercatat otomatis di sini." />
          ) : (
            <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-line">
              {data.recentActivity.map((a, i) => (
                <li key={i} className="relative flex gap-3">
                  <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-paper text-moss">
                    {a.entity === "letter" ? <FileText size={14} /> : a.entity === "resident" ? <UsersRound size={14} /> : a.entity === "news" ? <Newspaper size={14} /> : a.entity === "asset" ? <PackageOpen size={14} /> : <ShieldAlert size={14} />}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[13px] leading-snug text-ink"><span className="font-semibold">{a.actorName}</span> {activityLabel(a.action, a.entity)}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{formatDate(a.createdAt, true)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <p className="text-center text-[11px] text-muted">
        Sistem Informasi {APP_NAME} · Data penduduk yang ditampilkan adalah data dummy untuk pengujian.
      </p>
    </div>
  );
}
