"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink, FileText, KeyRound, LayoutDashboard, LockKeyhole, LogOut, MapPinned, Menu, Newspaper,
  PackageOpen, ShieldCheck, UsersRound, X, type LucideIcon,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { ROLE_LABELS, can, type Permission, type Role } from "@/lib/constants";
import { cn, initials } from "@/lib/format";

type NavItem = { href: string; label: string; icon: LucideIcon; permission?: Permission };
type NavGroup = { label: string; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    label: "Ikhtisar",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/dashboard/peta-penduduk", label: "Peta Penduduk", icon: MapPinned, permission: "residents.view" },
    ],
  },
  {
    label: "Pelayanan",
    items: [
      { href: "/dashboard/penduduk", label: "Data Penduduk", icon: UsersRound, permission: "residents.view" },
      { href: "/dashboard/surat", label: "Manajemen Surat", icon: FileText, permission: "letters.view" },
      { href: "/dashboard/aset", label: "Aset Desa", icon: PackageOpen, permission: "assets.view" },
      { href: "/dashboard/berita", label: "Berita & Informasi", icon: Newspaper, permission: "news.view" },
    ],
  },
  {
    label: "Administrasi",
    items: [
      { href: "/dashboard/pengguna", label: "Pengguna & Akses", icon: ShieldCheck, permission: "users.view" },
    ],
  },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-3" onClick={() => undefined}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-lime text-forest-deep shadow-[0_8px_20px_-8px_rgba(217,243,107,0.8)]">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 19.5h18M5.5 19.5V10l6.5-4.5L18.5 10v9.5M9.5 19.5v-5h5v5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 5.5V3.2M9.8 3.2h4.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      </span>
      {!compact ? (
        <span className="min-w-0">
          <span className="block font-display text-[1.35rem] font-semibold leading-none tracking-[-0.02em] text-white">Sukamaju</span>
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">Sistem Informasi Desa</span>
        </span>
      ) : null}
    </Link>
  );
}

function SidebarContent({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-7 pt-7"><Brand /></div>
      <nav className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-4 pb-6">
        {NAV.map((group) => {
          const items = group.items.filter((item) => !item.permission || can(role, item.permission));
          if (!items.length) return null;
          return (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">{group.label}</p>
              <div className="space-y-1">
                {items.map((item) => {
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition",
                        active
                          ? "bg-lime text-forest-deep shadow-[0_10px_24px_-14px_rgba(217,243,107,0.8)]"
                          : "text-white/70 hover:bg-white/[0.07] hover:text-white",
                      )}
                    >
                      <Icon size={18} strokeWidth={active ? 2.2 : 1.8} className={active ? "text-forest-deep" : "text-white/55 group-hover:text-lime"} />
                      <span>{item.label}</span>
                      {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-forest-deep/70" /> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">Publik</p>
          <a href="/berita" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-white/70 transition hover:bg-white/[0.07] hover:text-white">
            <ExternalLink size={18} strokeWidth={1.8} className="text-white/55 group-hover:text-lime" />
            Portal Berita Desa
          </a>
        </div>
      </nav>
      <div className="px-4 pb-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
          <div className="flex items-center gap-2 text-lime">
            <LockKeyhole size={15} />
            <span className="text-[11px] font-bold uppercase tracking-[0.12em]">Mode Aman</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-white/60">Data penduduk dan gambar dienkripsi AES-256-GCM sebelum disimpan.</p>
          <div className="mt-3 flex items-center gap-1.5 text-[10px] font-medium text-white/40">
            <ShieldCheck size={12} /> Sesi terverifikasi database
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppFrame({ user, children }: { user: { id: string; name: string; email: string; role: Role }; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const today = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date());

  return (
    <div className="min-h-dvh bg-bone">
      {/* Sidebar desktop */}
      <aside className="sidebar-grain fixed inset-y-0 left-0 z-40 hidden w-72 lg:block">
        <SidebarContent role={user.role} />
      </aside>

      {/* Sidebar mobile */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!open}>
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setOpen(false)}
          className={cn("absolute inset-0 bg-forest-deep/55 backdrop-blur-sm transition-opacity", open ? "opacity-100" : "opacity-0")}
        />
        <aside className={cn("sidebar-grain absolute inset-y-0 left-0 w-[17.5rem] max-w-[85vw] shadow-2xl transition-transform duration-300", open ? "translate-x-0" : "-translate-x-full")}>
          <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="absolute right-4 top-6 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <X size={18} />
          </button>
          <SidebarContent role={user.role} onNavigate={() => setOpen(false)} />
        </aside>
      </div>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-line/80 bg-bone/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-2 px-3.5 sm:h-[4.25rem] sm:gap-3 sm:px-6 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={() => setOpen(true)} aria-label="Buka menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-paper text-forest lg:hidden">
                <Menu size={19} />
              </button>
              <div className="hidden min-w-0 sm:block md:hidden lg:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Ruang Kerja Desa</p>
                <p className="truncate text-[13px] font-medium text-ink">{today}</p>
              </div>
              <div className="flex items-center gap-2 lg:hidden">
                <span className="hidden h-8 w-8 items-center justify-center rounded-xl bg-lime text-forest-deep sm:flex">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 19.5h18M5.5 19.5V10l6.5-4.5L18.5 10v9.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span className="font-display text-base font-semibold text-forest-deep sm:text-lg">Sukamaju</span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <a href="/berita" target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink transition hover:bg-mist md:inline-flex">
                <ExternalLink size={14} className="text-moss" /> Portal Publik
              </a>
              <div className="flex items-center gap-0.5 rounded-2xl border border-line bg-paper py-1 pl-1 sm:gap-2.5 sm:py-1.5 sm:pl-1.5 sm:pr-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-forest text-xs font-bold text-lime sm:h-9 sm:w-9">{initials(user.name)}</span>
                <span className="hidden min-w-0 leading-tight sm:block">
                  <span className="block max-w-[10rem] truncate text-[13px] font-semibold text-ink">{user.name}</span>
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-moss">{ROLE_LABELS[user.role]}</span>
                </span>
                <Link href="/dashboard/akun" title="Ganti kata sandi" aria-label="Ganti kata sandi" className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-mist hover:text-ink sm:h-8 sm:w-8">
                  <KeyRound size={15} />
                </Link>
                <form action={logoutAction}>
                  <button type="submit" title="Keluar" aria-label="Keluar dari akun" className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-[#fbe6df] hover:text-[#963c22] sm:h-8 sm:w-8">
                    <LogOut size={15} />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 pb-16 pt-5 sm:px-6 sm:pt-6 lg:px-10 lg:pt-8">{children}</main>
        <footer className="mx-auto flex max-w-[1400px] flex-col gap-1 border-t border-line/70 px-4 py-6 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <span>© {new Date().getFullYear()} Pemerintah Desa Sukamaju · Kecamatan Cisarua, Kabupaten Bogor</span>
          <span className="inline-flex items-center gap-1.5"><LockKeyhole size={11} /> Data terenkripsi AES-256-GCM</span>
        </footer>
      </div>
    </div>
  );
}
