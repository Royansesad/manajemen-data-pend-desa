import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { VILLAGE_ADDRESS, VILLAGE_DISTRICT, VILLAGE_NAME, VILLAGE_REGENCY } from "@/lib/constants";

export function BrandMark({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/berita" className="flex items-center gap-3">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${dark ? "bg-lime text-forest-deep" : "bg-forest text-lime"}`}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 19.5h18M5.5 19.5V10l6.5-4.5L18.5 10v9.5M9.5 19.5v-5h5v5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 5.5V3.2M9.8 3.2h4.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className={`block font-display text-[1.2rem] font-semibold leading-none tracking-[-0.02em] sm:text-[1.35rem] ${dark ? "text-white" : "text-forest-deep"}`}>Sukamaju</span>
        <span className={`mt-1 block text-[9px] font-semibold uppercase tracking-[0.14em] sm:text-[10px] sm:tracking-[0.16em] ${dark ? "text-white/50" : "text-moss"}`}>Portal Informasi Desa</span>
      </span>
    </Link>
  );
}

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bone/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:h-[4.5rem] sm:gap-4 sm:px-6">
        <BrandMark />
        <nav className="flex items-center gap-1.5 sm:gap-3">
          <Link href="/berita" className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-mist sm:block">Beranda</Link>
          <Link href="/berita#daftar-berita" className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-muted transition hover:bg-mist hover:text-ink md:block">Semua Berita</Link>
          <Link href="/login" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-forest px-3 py-2.5 text-[13px] font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)] transition hover:bg-forest-deep sm:px-4 sm:text-sm">
            <span className="sm:hidden">Masuk</span>
            <span className="hidden sm:inline">Masuk Ruang Kerja</span>
            <ArrowUpRight size={15} className="hidden sm:block" />
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="sidebar-grain mt-16 text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-12 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <BrandMark dark />
          <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-white/60">
            Portal informasi resmi {VILLAGE_NAME}. Menyajikan berita, pengumuman, dan kegiatan masyarakat desa.
          </p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Kantor Desa</p>
          <p className="mt-3 flex gap-2 text-[13px] leading-relaxed text-white/70"><MapPin size={15} className="mt-0.5 shrink-0 text-lime" /><span>{VILLAGE_ADDRESS}</span></p>
          <p className="mt-2 text-[12px] text-white/45">{VILLAGE_DISTRICT} · {VILLAGE_REGENCY}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Tautan</p>
          <ul className="mt-3 space-y-2 text-[13px] text-white/70">
            <li><Link href="/berita" className="transition hover:text-lime">Beranda Portal</Link></li>
            <li><Link href="/login" className="transition hover:text-lime">Ruang Kerja Perangkat Desa</Link></li>
            <li><span className="text-white/40">Jam pelayanan: Senin–Jumat, 08.00–15.00 WIB</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-[11px] text-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© 2026 Pemerintah {VILLAGE_NAME}</span>
          <span>Seluruh berita dan gambar disimpan terenkripsi di server desa.</span>
        </div>
      </div>
    </footer>
  );
}
