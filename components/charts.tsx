import { formatNumber } from "@/lib/format";

const PALETTE = ["#10392c", "#e47752", "#d9a53a", "#6c8f6f", "#8a6f5a", "#5a7f95", "#b05c7a", "#6d7f3f"];

export function GenderDonut({ male, female, size = 168 }: { male: number; female: number; size?: number }) {
  const total = Math.max(male + female, 1);
  const stroke = 18;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const maleLen = (male / total) * c;
  const gap = 0; // segmen rapat
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Laki-laki ${male}, Perempuan ${female}`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eee9df" strokeWidth={stroke} />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#10392c" strokeWidth={stroke}
            strokeDasharray={`${Math.max(0, maleLen - gap)} ${c}`} strokeLinecap="butt"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e47752" strokeWidth={stroke}
            strokeDasharray={`${Math.max(0, c - maleLen - gap)} ${c}`} strokeDashoffset={-maleLen}
            strokeLinecap="butt" transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Total</span>
          <span className="font-display text-2xl font-semibold text-forest-deep">{formatNumber(male + female)}</span>
          <span className="text-[10px] text-muted">jiwa</span>
        </div>
      </div>
      <div className="w-full space-y-3">
        <LegendRow color="#10392c" label="Laki-laki" value={male} total={male + female} />
        <LegendRow color="#e47752" label="Perempuan" value={female} total={male + female} />
      </div>
    </div>
  );
}

function LegendRow({ color, label, value, total }: { color: string; label: string; value: number; total: number }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-medium text-ink"><span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />{label}</span>
        <span className="text-muted"><span className="font-semibold text-ink">{formatNumber(value)}</span> · {pct.toFixed(1)}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#eee9df]">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export function AgeBarChart({ data, height = 200 }: { data: Array<{ label: string; male: number; female: number }>; height?: number }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.male, d.female]));
  return (
    <div>
      <div className="mb-4 flex items-center gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-forest" />Laki-laki</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-clay" />Perempuan</span>
      </div>
      <div className="relative flex items-end gap-2 sm:gap-5" style={{ height }}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <div key={g} className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#e8e2d7]" style={{ bottom: `${g * 100}%` }} />
        ))}
        {data.map((d) => (
          <div key={d.label} className="relative flex h-full flex-1 flex-col justify-end">
            <div className="flex h-full items-end justify-center gap-1 sm:gap-2.5">
              <div className="group relative flex w-4 justify-center sm:w-7" style={{ height: `${Math.max((d.male / max) * 100, d.male > 0 ? 2 : 0)}%` }}>
                <div className="h-full w-full rounded-t-[6px] bg-forest transition group-hover:bg-moss" title={`${d.label} · Laki-laki: ${formatNumber(d.male)}`} />
              </div>
              <div className="group relative flex w-4 justify-center sm:w-7" style={{ height: `${Math.max((d.female / max) * 100, d.female > 0 ? 2 : 0)}%` }}>
                <div className="h-full w-full rounded-t-[6px] bg-clay transition group-hover:bg-[#d56742]" title={`${d.label} · Perempuan: ${formatNumber(d.female)}`} />
              </div>
            </div>
            <div className="mt-2.5 text-center text-[10px] font-medium leading-tight text-muted sm:text-[11px]">
              {d.label.replace(/\s*\(.*\)/, "")}
              <span className="block text-[10px] font-semibold text-ink">{formatNumber(d.male + d.female)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HorizontalBars({
  data, color = "forest", showRank = false, maxItems, suffix = "jiwa",
}: {
  data: Array<{ label: string; count: number }>;
  color?: "forest" | "clay" | "moss" | "sun";
  showRank?: boolean;
  maxItems?: number;
  suffix?: string;
}) {
  const items = maxItems ? data.slice(0, maxItems) : data;
  const max = Math.max(1, ...items.map((d) => d.count));
  const colors: Record<string, string> = { forest: "#10392c", clay: "#e47752", moss: "#4f8a6f", sun: "#d9a53a" };
  return (
    <div className="space-y-3">
      {items.map((d, i) => (
        <div key={d.label} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2 text-sm sm:grid-cols-[minmax(0,11rem)_1fr_auto] sm:gap-3">
          <span className="flex min-w-0 items-center gap-2 text-ink">
            {showRank ? <span className="w-4 shrink-0 text-[11px] font-bold text-muted">{i + 1}</span> : null}
            <span className="truncate text-[13px]">{d.label}</span>
          </span>
          <div className="h-2 overflow-hidden rounded-full bg-[#eee9df]">
            <div className="h-full rounded-full" style={{ width: `${(d.count / max) * 100}%`, background: colors[color] }} />
          </div>
          <span className="min-w-[3.25rem] text-right text-[11px] tabular-nums text-muted sm:min-w-[4.5rem] sm:text-xs"><span className="font-semibold text-ink">{formatNumber(d.count)}</span> {suffix}</span>
        </div>
      ))}
    </div>
  );
}

export function MultiBarList({ items }: { items: Array<{ label: string; count: number }> }) {
  const max = Math.max(1, ...items.map((d) => d.count));
  return (
    <div className="space-y-4">
      {items.map((d, i) => (
        <div key={d.label}>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
            <span className="truncate text-[13px] text-ink">{d.label}</span>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-ink">{formatNumber(d.count)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#eee9df]">
            <div className="h-full rounded-full" style={{ width: `${(d.count / max) * 100}%`, background: PALETTE[i % PALETTE.length] }} />
          </div>
        </div>
      ))}
    </div>
  );
}
