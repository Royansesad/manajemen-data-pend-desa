import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft, Cake, GraduationCap, HeartPulse, Home, IdCard, MapPin, Pencil, Phone, ShieldCheck,
  UsersRound, VenusAndMars,
} from "lucide-react";
import { DeleteForm } from "@/components/action-forms";
import { Alert, Badge, Card, PageHeader, PageSkeleton } from "@/components/ui";
import { deleteResident } from "@/lib/actions/residents";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getResidentById } from "@/lib/data/residents";
import { isUuid } from "@/lib/db";
import { formatDate, formatNumber, initials } from "@/lib/format";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function ResidentDetailPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResidentDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function Info({ icon: Icon, label, value, wide = false }: { icon: typeof Home; label: string; value: string; wide?: boolean }) {
  return (
    <div className={`flex gap-3 rounded-2xl border border-line/70 bg-[#fffcf6] p-3.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-mist text-moss"><Icon size={15} /></span>
      <div className="min-w-0">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted">{label}</p>
        <p className="mt-0.5 break-words text-[13.5px] font-medium leading-snug text-ink">{value || "—"}</p>
      </div>
    </div>
  );
}

async function ResidentDetailContent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requirePermission("residents.view");
  if (!isUuid(id)) notFound();
  const r = await getResidentById(id);
  if (!r) notFound();

  const pesan = typeof sp.pesan === "string" ? sp.pesan : "";
  const mapHref = `/dashboard/peta-penduduk?lat=${r.latitude}&lng=${r.longitude}&nama=${encodeURIComponent(r.name)}`;

  return (
    <div>
      <PageHeader
        eyebrow="Detail Penduduk"
        title={r.name}
        description={`NIK ${r.nik} · Terdaftar ${formatDate(r.createdAt)} · Terakhir diperbarui ${formatDate(r.updatedAt, true)}`}
        actions={
          <>
            <Link href="/dashboard/penduduk" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
              <ArrowLeft size={16} /> Kembali
            </Link>
            {can(user.role, "residents.edit") ? (
              <Link href={`/dashboard/penduduk/${r.id}/edit`} className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-deep">
                <Pencil size={15} /> Ubah Data
              </Link>
            ) : null}
            {can(user.role, "residents.delete") ? (
              <DeleteForm action={deleteResident.bind(null, r.id)} confirmMessage={`Hapus data penduduk "${r.name}"? Tindakan ini tidak dapat dibatalkan.`} label="Hapus" />
            ) : null}
          </>
        }
      />

      {pesan === "diperbarui" ? <Alert tone="success" className="mb-5">Perubahan data penduduk berhasil disimpan.</Alert> : null}

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_21rem]">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><IdCard size={17} /></span>
              <div>
                <h2 className="font-display text-lg font-semibold text-forest-deep">Identitas Pribadi</h2>
                <p className="text-xs text-muted">Data kependudukan yang tercatat di sistem desa</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Info icon={IdCard} label="NIK" value={r.nik} />
              <Info icon={Home} label="Nomor Kartu Keluarga" value={r.familyCard} />
              <Info icon={VenusAndMars} label="Jenis kelamin" value={r.gender} />
              <Info icon={Cake} label="Tempat, tanggal lahir" value={`${r.birthPlace}, ${r.birthDate}`} />
              <Info icon={UsersRound} label="Usia saat ini" value={`${formatNumber(r.age)} tahun`} />
              <Info icon={HeartPulse} label="Golongan darah" value={r.bloodType === "-" ? "Belum diketahui" : r.bloodType} />
              <Info icon={HeartPulse} label="Agama" value={r.religion} />
              <Info icon={UsersRound} label="Status perkawinan" value={r.maritalStatus} />
              <Info icon={GraduationCap} label="Pendidikan terakhir" value={r.education} />
              <Info icon={UsersRound} label="Pekerjaan" value={r.occupation} />
              <Info icon={Phone} label="Nomor telepon" value={r.phone} />
              <Info icon={Phone} label="Email" value={r.email || "—"} />
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><MapPin size={17} /></span>
              <div>
                <h2 className="font-display text-lg font-semibold text-forest-deep">Alamat & Lokasi</h2>
                <p className="text-xs text-muted">Domisili dan koordinat tempat tinggal</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Info icon={MapPin} label="Alamat lengkap" value={r.address} wide />
              <Info icon={Home} label="RT / RW" value={`${r.rt} / ${r.rw}`} />
              <Info icon={MapPin} label="Dusun" value={r.hamlet} />
              <Info icon={MapPin} label="Kode pos" value={r.postalCode} />
              <Info icon={Home} label="Status kependudukan" value={r.residencyStatus} />
              <Info icon={MapPin} label="Koordinat" value={`${r.latitude.toFixed(6)}, ${r.longitude.toFixed(6)}`} />
            </div>
            <Link href={mapHref} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-mist px-4 py-2.5 text-sm font-semibold text-forest transition hover:bg-sage">
              <MapPin size={15} /> Lihat lokasi di Peta Penduduk
            </Link>
          </Card>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24">
          <Card className="hero-grain overflow-hidden p-5 text-white">
            <div className="flex items-center gap-3.5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-lime font-display text-xl font-bold text-forest-deep">{initials(r.name)}</span>
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-semibold leading-tight">{r.name}</p>
                <p className="mt-1 text-xs text-white/60">Penduduk Desa Sukamaju</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">{r.gender}</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">{r.age} tahun</span>
              <span className="rounded-full bg-lime/20 px-2.5 py-1 text-[11px] font-semibold text-lime">{r.hamlet}</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45">Status</p>
                <p className="mt-1 text-sm font-semibold">{r.residencyStatus}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45">KK</p>
                <p className="mt-1 text-sm font-semibold">•••• {r.familyCard.slice(-4)}</p>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-moss"><ShieldCheck size={17} /><h3 className="text-sm font-semibold text-forest-deep">Penyimpanan Terenkripsi</h3></div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              NIK, nama, nomor KK, alamat, dan atribut pribadi lainnya disimpan sebagai ciphertext AES-256-GCM. Data hanya didekripsi di server saat ditampilkan kepada pengguna yang berwenang.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="green">AES-256-GCM</Badge>
              <Badge tone="neutral">Audit trail aktif</Badge>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
