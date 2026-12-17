import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { cn } from "@/lib/format";

export const inputCls = "input-base";
export const selectCls = "input-base appearance-none bg-[length:16px] bg-[right_0.7rem_center] bg-no-repeat pr-9";
export const selectStyle = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2367746c' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
};
export const textareaCls = "input-base min-h-28 resize-y leading-relaxed";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("surface", className)}>{children}</section>;
}

export function PageHeader({
  eyebrow, title, description, actions,
}: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow ? <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-moss">{eyebrow}</p> : null}
        <h1 className="break-words font-display text-[1.65rem] font-semibold leading-[1.1] tracking-[-0.02em] text-forest-deep sm:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

const badgeTones: Record<string, string> = {
  green: "bg-[#e5f0e6] text-[#1e5a3c] ring-[#c9dfcd]",
  lime: "bg-[#f0f8cf] text-[#3c5312] ring-[#dce9a8]",
  amber: "bg-[#fcf1d5] text-[#77520b] ring-[#f1dfae]",
  red: "bg-[#fbe6df] text-[#963c22] ring-[#f2c9bb]",
  blue: "bg-[#e4eef4] text-[#25506a] ring-[#c6dce9]",
  neutral: "bg-[#eeece5] text-[#566159] ring-[#dfdbd1]",
};

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: keyof typeof badgeTones; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ring-1 ring-inset", badgeTones[tone] ?? badgeTones.neutral, className)}>
      {children}
    </span>
  );
}

export function statusTone(toneKey: string): "green" | "amber" | "red" | "blue" | "neutral" {
  switch (toneKey) {
    case "disetujui": case "published": case "baik": return "green";
    case "diajukan": case "draft": case "rusak_ringan": return "amber";
    case "ditolak": case "rusak_berat": return "red";
    case "diproses": return "blue";
    default: return "neutral";
  }
}

const alertTones: Record<string, string> = {
  success: "border-[#c9dfcd] bg-[#eef6ef] text-[#1e5a3c]",
  error: "border-[#f2c9bb] bg-[#fdf1ec] text-[#8f371f]",
  warning: "border-[#f1dfae] bg-[#fdf7e7] text-[#77520b]",
  info: "border-[#c6dce9] bg-[#eef5f9] text-[#25506a]",
};

export function Alert({ tone = "info", children, className }: { tone?: "success" | "error" | "warning" | "info"; children: ReactNode; className?: string }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-xl border px-4 py-3 text-sm leading-relaxed", alertTones[tone], className)}>
      {children}
    </div>
  );
}

export function Field({
  label, htmlFor, error, hint, required, children, className,
}: { label: string; htmlFor?: string; error?: string; hint?: string; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="field-label">
        {label} {required ? <span className="text-clay">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p> : null}
      {error ? <p className="mt-1.5 text-xs font-medium text-[#a14024]">{error}</p> : null}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-moss">
        <Inbox size={22} strokeWidth={1.7} />
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {description ? <p className="max-w-sm text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function Pagination({
  basePath, params, page, totalPages, total, itemLabel = "data",
}: {
  basePath: string;
  params?: Record<string, string | undefined>;
  page: number;
  totalPages: number;
  total?: number;
  itemLabel?: string;
}) {
  const hrefFor = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params ?? {})) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  if (totalPages <= 1) {
    return total !== undefined ? <p className="text-xs text-muted">Menampilkan {total.toLocaleString("id-ID")} {itemLabel}</p> : null;
  }
  const pages: Array<number | "…"> = [];
  const push = (p: number | "…") => { if (pages[pages.length - 1] !== p) pages.push(p); };
  push(1);
  for (let p = Math.max(2, page - 1); p <= Math.min(totalPages - 1, page + 1); p++) push(p);
  if (page - 1 > 3) push("…");
  if (page + 1 < totalPages - 2) push("…");
  if (totalPages > 1) push(totalPages);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-4 sm:flex-row sm:px-5">
      <p className="text-center text-xs text-muted sm:text-left">
        Halaman <span className="font-semibold text-ink">{page}</span> dari {totalPages}
        {total !== undefined ? ` · ${total.toLocaleString("id-ID")} ${itemLabel}` : ""}
      </p>
      <div className="flex items-center gap-1">
        <Link
          href={hrefFor(Math.max(1, page - 1))}
          aria-disabled={page <= 1}
          className={cn("flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-paper text-ink transition hover:bg-mist sm:h-8 sm:w-8", page <= 1 && "pointer-events-none opacity-40")}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft size={16} />
        </Link>
        <span className="px-2 text-xs font-medium text-muted sm:hidden">
          {page} / {totalPages}
        </span>
        <div className="hidden items-center gap-1 sm:flex">
          {pages.map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className="px-1 text-xs text-muted">…</span>
            ) : (
              <Link
                key={p}
                href={hrefFor(p)}
                aria-current={p === page ? "page" : undefined}
                className={cn(
                  "flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition",
                  p === page ? "border-forest bg-forest text-white" : "border-line bg-paper text-ink hover:bg-mist",
                )}
              >
                {p}
              </Link>
            ),
          )}
        </div>
        <Link
          href={hrefFor(Math.min(totalPages, page + 1))}
          aria-disabled={page >= totalPages}
          className={cn("flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-paper text-ink transition hover:bg-mist sm:h-8 sm:w-8", page >= totalPages && "pointer-events-none opacity-40")}
          aria-label="Halaman berikutnya"
        >
          <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-3 w-24 rounded-full bg-[#e6e0d5]" />
        <div className="h-9 w-64 rounded-xl bg-[#e6e0d5]" />
        <div className="h-4 w-96 max-w-full rounded-full bg-[#ece7dd]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-[1.25rem] bg-[#eae5db]" />)}
      </div>
      <div className="h-80 rounded-[1.25rem] bg-[#eae5db]" />
    </div>
  );
}

export function dt(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));
}
