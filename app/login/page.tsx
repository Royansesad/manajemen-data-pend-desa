import type { Metadata } from "next";
import { DatabaseZap, FileCheck2, LockKeyhole, MapPinned, UsersRound } from "lucide-react";
import { LoginForm, type DemoAccount } from "@/components/LoginForm";

export const metadata: Metadata = { title: "Masuk" };

const FEATURES = [
  { icon: UsersRound, title: "Penduduk terpadu", text: "Satu data untuk profil warga, kartu keluarga, wilayah, dan peta sebaran." },
  { icon: FileCheck2, title: "Surat tanpa hambatan", text: "Ajukan, proses, setujui, lalu cetak surat resmi dalam format PDF." },
  { icon: MapPinned, title: "Aset terpetakan", text: "Setiap aset desa tercatat lengkap dengan koordinat dan riwayat perubahan." },
];

export default function LoginPage() {
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const demoAccounts: DemoAccount[] = demoMode
    ? [
        { role: "Super Admin", email: "superadmin@desa.id", password: "SuperAdmin#2026", name: "Suryana Wijaya" },
        { role: "Admin", email: "admin@desa.id", password: "AdminDesa#2026", name: "Rina Kartika" },
        { role: "Petugas", email: "petugas@desa.id", password: "PetugasDesa#2026", name: "Dedi Kurniawan" },
      ]
    : [];

  return (
    <div className="grid min-h-dvh bg-bone lg:grid-cols-[1.04fr_0.96fr]">
      {/* Panel kiri */}
      <section className="hero-grain relative hidden overflow-hidden px-10 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-8 top-40 h-44 w-44 rounded-full border border-lime/25" />
        <div className="pointer-events-none absolute bottom-[-6rem] left-[-4rem] h-72 w-72 rounded-full bg-clay/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime text-forest-deep">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 19.5h18M5.5 19.5V10l6.5-4.5L18.5 10v9.5M9.5 19.5v-5h5v5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12 5.5V3.2M9.8 3.2h4.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <p className="font-display text-2xl font-semibold leading-none">Sukamaju</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">Sistem Informasi Desa</p>
          </div>
        </div>

        <div className="relative max-w-xl py-10">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-lime">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" /> Desa Sukamaju · Cisarua · Bogor
          </p>
          <h2 className="font-display text-[3.4rem] font-semibold leading-[0.98] tracking-[-0.035em] xl:text-[4.1rem]">
            Pelayanan desa,<br />
            <span className="italic text-lime">rapi dan aman.</span>
          </h2>
          <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-white/70">
            Tinggalkan buku catatan yang tercecer. Kelola seluruh layanan administrasi desa dari satu ruang kerja yang tertata, cepat, dan terlindungi.
          </p>

          <div className="mt-10 grid gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="flex gap-3.5">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-lime">
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{f.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-white/55">{f.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-medium text-white/50">
          <span className="inline-flex items-center gap-1.5"><LockKeyhole size={13} className="text-lime" /> Enkripsi AES-256-GCM</span>
          <span className="inline-flex items-center gap-1.5"><DatabaseZap size={13} className="text-lime" /> Basis data Neon PostgreSQL</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheckIcon /> Hak akses berbasis peran</span>
        </div>
      </section>

      {/* Panel kanan */}
      <section className="flex flex-col px-4 py-6 sm:px-10 sm:py-7 lg:px-14 xl:px-20">
        <div className="flex items-center gap-2.5 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-lime">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 19.5h18M5.5 19.5V10l6.5-4.5L18.5 10v9.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <div>
            <p className="font-display text-xl font-semibold leading-none text-forest-deep">Sukamaju</p>
            <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-moss">Sistem Informasi Desa</p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-8 sm:py-10 lg:py-6">
          <LoginForm demoAccounts={demoAccounts} />
        </div>

        <div className="flex flex-col items-start justify-between gap-2 text-[11px] text-muted sm:flex-row sm:items-center">
          <span>© 2026 Pemerintah Desa Sukamaju</span>
          <span>Kecamatan Cisarua, Kabupaten Bogor</span>
        </div>
      </section>
    </div>
  );
}

function ShieldCheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-lime" aria-hidden="true">
      <path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1 1 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
