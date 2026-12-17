import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bone px-4 py-10">
      <div className="surface w-full max-w-md p-6 text-center sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-mist text-moss"><Compass size={26} /></span>
        <p className="mt-5 font-display text-5xl font-semibold text-forest-deep">404</p>
        <h1 className="mt-2 font-display text-xl font-semibold text-forest-deep">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">Halaman yang Anda cari tidak tersedia, sudah dipindahkan, atau data telah dihapus.</p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/dashboard" className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-deep"><ArrowLeft size={15} /> Ke Dashboard</Link>
          <Link href="/berita" className="inline-flex items-center justify-center rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist">Portal Berita</Link>
        </div>
      </div>
    </div>
  );
}
