import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft, CalendarClock, CheckCircle2, CircleDot, Clock3, FileDown, FileText,
  Printer, UserRound, XCircle,
} from "lucide-react";
import { DecisionForm } from "@/components/DecisionForm";
import { Alert, Badge, Card, PageHeader, PageSkeleton, statusTone } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getLetterById } from "@/lib/data/letters";
import { isUuid } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function LetterDetailPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LetterDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const MESSAGES: Record<string, string> = {
  diajukan: "Pengajuan surat berhasil dibuat dan menunggu verifikasi.",
  diproses: "Status surat diperbarui menjadi Diproses.",
  disetujui: "Surat disetujui. Nomor surat resmi telah diterbitkan dan PDF siap dicetak.",
  ditolak: "Pengajuan surat telah ditolak. Alasan penolakan tercatat pada surat.",
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line/70 bg-[#fffcf6] p-3.5">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted">{label}</p>
      <p className="mt-1 break-words text-[13.5px] font-medium leading-relaxed text-ink">{value || "—"}</p>
    </div>
  );
}

function Step({ state, title, description, icon: Icon }: { state: "done" | "current" | "pending"; title: string; description: string; icon: typeof CircleDot }) {
  return (
    <div className="flex gap-3">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${state === "done" ? "border-forest bg-forest text-lime" : state === "current" ? "border-clay bg-clay-soft text-clay" : "border-line bg-paper text-muted/60"}`}>
        <Icon size={14} />
      </span>
      <div className="pt-0.5">
        <p className={`text-[13px] font-semibold ${state === "pending" ? "text-muted" : "text-ink"}`}>{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{description}</p>
      </div>
    </div>
  );
}

async function LetterDetailContent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requirePermission("letters.view");
  if (!isUuid(id)) notFound();
  const l = await getLetterById(id);
  if (!l) notFound();

  const pesan = typeof sp.pesan === "string" ? sp.pesan : "";
  const isFinal = l.status === "disetujui" || l.status === "ditolak";
  const canDecide = can(user.role, "letters.decide");
  const canProcess = can(user.role, "letters.process");
  let decisions: Array<"setujui" | "tolak" | "proses"> = [];
  if (!isFinal) {
    if (canDecide) decisions = l.status === "diajukan" ? ["setujui", "tolak", "proses"] : ["setujui", "tolak"];
    else if (canProcess) decisions = ["proses"];
  }
  const defaultDecision = decisions[0] ?? "setujui";

  const step2Done = l.status === "diproses" || l.status === "disetujui" || (l.status === "ditolak" && Boolean(l.decidedAt));
  const step2Current = l.status === "diproses";

  return (
    <div>
      <PageHeader
        eyebrow="Detail Pengajuan Surat"
        title={l.typeLabel}
        description={`Kode tiket ${l.ticketCode} · Diajukan ${formatDateTime(l.submittedAt)}`}
        actions={
          <>
            <Link href="/dashboard/surat" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
              <ArrowLeft size={16} /> Kembali
            </Link>
            {l.status === "disetujui" ? (
              <a href={`/api/letters/${l.id}/pdf`} className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)] transition hover:bg-forest-deep">
                <FileDown size={16} /> Cetak PDF
              </a>
            ) : null}
          </>
        }
      />

      {pesan && MESSAGES[pesan] ? <Alert tone={pesan === "ditolak" ? "warning" : "success"} className="mb-5">{MESSAGES[pesan]}</Alert> : null}

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><UserRound size={17} /></span>
              <div>
                <h2 className="font-display text-lg font-semibold text-forest-deep">Data Pemohon</h2>
                <p className="text-xs text-muted">Identitas pemohon yang tercatat pada pengajuan</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Row label="Nama lengkap" value={l.applicantName} />
              <Row label="NIK" value={l.applicantNik} />
              <Row label="Nomor telepon" value={l.applicantPhone} />
              <Row label="Kode tiket" value={l.ticketCode} />
              <div className="sm:col-span-2"><Row label="Alamat pemohon" value={l.applicantAddress} /></div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><FileText size={17} /></span>
              <div>
                <h2 className="font-display text-lg font-semibold text-forest-deep">Isi Pengajuan</h2>
                <p className="text-xs text-muted">Jenis surat, keperluan, dan catatan pemohon</p>
              </div>
            </div>
            <div className="grid gap-3">
              <Row label="Jenis surat" value={l.typeLabel} />
              <Row label="Keperluan" value={l.purpose} />
              <Row label="Catatan tambahan" value={l.notes || "—"} />
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-forest-deep">Riwayat Proses</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Step state="done" title="Diajukan" description={formatDateTime(l.submittedAt)} icon={CheckCircle2} />
              <Step
                state={step2Done ? "done" : step2Current ? "current" : "pending"}
                title="Verifikasi & Proses"
                description={l.status === "diajukan" ? "Menunggu verifikasi petugas" : l.status === "diproses" ? "Sedang diproses petugas" : "Telah diverifikasi"}
                icon={step2Current ? Clock3 : CircleDot}
              />
              <Step
                state={isFinal ? "done" : "pending"}
                title={l.status === "ditolak" ? "Ditolak" : "Keputusan"}
                description={isFinal ? `${l.status === "disetujui" ? "Disetujui" : "Ditolak"} oleh ${l.decidedBy || "pejabat berwenang"} · ${formatDateTime(l.decidedAt)}` : "Menunggu keputusan admin"}
                icon={l.status === "ditolak" ? XCircle : CheckCircle2}
              />
            </div>
          </Card>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Status Pengajuan</p>
                <div className="mt-2"><Badge tone={statusTone(l.status)}>{l.statusLabel}</Badge></div>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mist text-moss">
                {l.status === "disetujui" ? <CheckCircle2 size={18} /> : l.status === "ditolak" ? <XCircle size={18} /> : <CalendarClock size={18} />}
              </span>
            </div>

            {l.letterNumber ? (
              <div className="mt-4 rounded-xl bg-[#eef6ef] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#1e5a3c]">Nomor Surat Resmi</p>
                <p className="mt-1 text-sm font-semibold text-[#15452d]">{l.letterNumber}</p>
              </div>
            ) : null}

            {l.status === "ditolak" && l.rejectionReason ? (
              <div className="mt-4 rounded-xl border border-[#f2c9bb] bg-[#fdf1ec] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#963c22]">Alasan Penolakan</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[#7d2f19]">{l.rejectionReason}</p>
              </div>
            ) : null}

            <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-xs">
              <div className="flex justify-between gap-3"><dt className="text-muted">Dibuat oleh</dt><dd className="text-right font-medium text-ink">{l.createdBy || "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Diputuskan oleh</dt><dd className="text-right font-medium text-ink">{l.decidedBy || "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Diperbarui</dt><dd className="text-right font-medium text-ink">{formatDate(l.updatedAt, true)}</dd></div>
            </dl>
          </Card>

          {decisions.length > 0 ? (
            <Card className="p-5">
              <h2 className="font-display text-lg font-semibold text-forest-deep">{canDecide ? "Keputusan Surat" : "Tindakan Petugas"}</h2>
              <p className="mb-4 mt-1 text-xs leading-relaxed text-muted">
                {canDecide ? "Tinjau data pemohon sebelum menyetujui atau menolak. Keputusan akhir bersifat permanen." : "Tandai surat ini sedang diproses setelah berkas dinyatakan lengkap."}
              </p>
              <DecisionForm key={l.status} letterId={l.id} decisions={decisions} defaultDecision={defaultDecision} />
            </Card>
          ) : l.status === "diajukan" && !canProcess ? (
            <Card className="p-4 text-xs leading-relaxed text-muted">Anda tidak memiliki izin untuk memproses pengajuan ini.</Card>
          ) : null}

          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><Printer size={17} /></span>
              <div>
                <h3 className="text-sm font-semibold text-forest-deep">Cetak Surat Resmi</h3>
                <p className="text-[11px] text-muted">Format PDF A4 dengan kop desa</p>
              </div>
            </div>
            {l.status === "disetujui" ? (
              <>
                <p className="mt-3 text-xs leading-relaxed text-muted">Surat siap dicetak. Dokumen dibuat ulang dari data terenkripsi setiap kali diunduh dan tercatat di jejak audit.</p>
                <a href={`/api/letters/${l.id}/pdf`} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-forest-deep transition hover:bg-[#cbe95a]">
                  <FileDown size={16} /> Unduh Surat PDF
                </a>
              </>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-muted">Tombol cetak PDF aktif setelah surat berstatus <strong className="text-ink">Disetujui</strong>.</p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
