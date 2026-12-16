"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, MapPinned, Table2 } from "lucide-react";
import { cn } from "@/lib/format";

const TABS = [
  { href: "/dashboard/penduduk", label: "Data Penduduk", icon: Table2 },
  { href: "/dashboard/peta-penduduk", label: "Peta Penduduk", icon: MapPinned },
  { href: "/dashboard/penduduk/kelompok", label: "Analisis & Pengelompokan", icon: BarChart3 },
];

export function ResidentTabs() {
  const pathname = usePathname();
  return (
    <div className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-line bg-[#ece8df] p-1.5">
      {TABS.map((tab) => {
        const active = tab.href === "/dashboard/penduduk" ? pathname === tab.href : pathname.startsWith(tab.href);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition",
              active ? "bg-paper text-forest-deep shadow-[0_4px_14px_-8px_rgba(23,35,29,0.5)]" : "text-muted hover:bg-paper/60 hover:text-ink",
            )}
          >
            <Icon size={15} className={active ? "text-moss" : ""} />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
