import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { Alert, Card, PageHeader, PageSkeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AccountPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AccountContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AccountContent({ searchParams }: { searchParams: SearchParams }) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);
  const changed = sp.pesan === "diubah";
  return (
    <div>
      <PageHeader
        eyebrow="Keamanan Akun"
        title="Ganti Kata Sandi"
        description={`Perbarui kata sandi untuk akun ${user.email}. Sesi di perangkat lain akan diakhiri setelah kata sandi diganti.`}
        actions={
          <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">
            <ArrowLeft size={16} /> Kembali
          </Link>
        }
      />
      {changed ? <Alert tone="success" className="mb-5">Kata sandi berhasil diubah. Sesi di perangkat lain telah diakhiri.</Alert> : null}
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_21rem]">
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><KeyRound size={17} /></span>
            <div>
              <h2 className="font-display text-lg font-semibold text-forest-deep">Kata Sandi Baru</h2>
              <p className="text-xs text-muted">Gunakan kata sandi yang kuat dan tidak dipakai di layanan lain.</p>
            </div>
          </div>
          <ChangePasswordForm />
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-moss"><ShieldCheck size={17} /><h3 className="text-sm font-semibold text-forest-deep">Tips Keamanan</h3></div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
            <li>Gunakan minimal 10 karakter dengan campuran huruf besar, huruf kecil, angka, dan simbol.</li>
            <li>Jangan bagikan kata sandi kepada pengguna lain, termasuk sesama petugas.</li>
            <li>Setelah kata sandi diganti, semua sesi di perangkat lain otomatis diakhiri.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
