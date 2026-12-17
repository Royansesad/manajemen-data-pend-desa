"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { SubmitButton } from "@/components/action-forms";
import { Alert, Field, textareaCls } from "@/components/ui";
import { decideLetter } from "@/lib/actions/letters";
import { cn } from "@/lib/format";

type Decision = "setujui" | "tolak" | "proses";

const META: Record<Decision, { label: string; active: string; icon: typeof CheckCircle2; pending: string }> = {
  setujui: { label: "Setujui", active: "border-[#2f6b54] bg-[#e5f0e6] text-[#1e5a3c]", icon: CheckCircle2, pending: "Menyetujui surat…" },
  tolak: { label: "Tolak", active: "border-[#d56742] bg-[#fbe6df] text-[#963c22]", icon: XCircle, pending: "Menolak surat…" },
  proses: { label: "Tandai Diproses", active: "border-[#5a8fb0] bg-[#e4eef4] text-[#25506a]", icon: Clock, pending: "Memperbarui status…" },
};

export function DecisionForm({ letterId, decisions, defaultDecision }: { letterId: string; decisions: Decision[]; defaultDecision: Decision }) {
  const [state, action] = useActionState(decideLetter, undefined);
  const [decision, setDecision] = useState<Decision>(defaultDecision);
  const meta = META[decision];

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={letterId} />
      <input type="hidden" name="decision" value={decision} />
      {state?.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

      {decisions.length > 1 ? (
        <div>
          <p className="field-label">Keputusan</p>
          <div className={cn("grid gap-2", decisions.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
            {decisions.map((d) => {
              const m = META[d];
              const Icon = m.icon;
              const active = decision === d;
              return (
                <button
                  key={d} type="button" onClick={() => setDecision(d)} aria-pressed={active}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11.5px] font-semibold transition",
                    active ? m.active : "border-line bg-paper text-muted hover:bg-mist hover:text-ink",
                  )}
                >
                  <Icon size={16} />
                  {d === "proses" ? "Proses" : m.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold", meta.active)}>
          <meta.icon size={15} /> {decisions[0] === "proses" ? "Tandai surat sedang diproses" : meta.label}
        </div>
      )}

      {decision === "tolak" || decision === "setujui" ? (
        <Field
          label={decision === "tolak" ? "Alasan penolakan" : "Catatan keputusan (opsional)"}
          htmlFor="reason"
          error={state?.errors?.reason}
          hint={decision === "tolak" ? "Wajib diisi, minimal 5 karakter. Alasan akan ditampilkan kepada petugas." : "Boleh dikosongkan."}
          required={decision === "tolak"}
        >
          <textarea
            id="reason" name="reason" rows={3} maxLength={500} defaultValue={state?.values?.reason ?? ""} className={textareaCls}
            placeholder={decision === "tolak" ? "Contoh: Berkas persyaratan belum lengkap." : "Catatan tambahan untuk arsip surat"}
          />
        </Field>
      ) : null}

      <SubmitButton className="w-full py-2.5" pendingText={meta.pending} variant={decision === "tolak" ? "clay" : "primary"} icon={<meta.icon size={16} />}>
        {decision === "proses" ? "Tandai Diproses" : decision === "tolak" ? "Tolak Pengajuan" : "Setujui & Terbitkan Nomor"}
      </SubmitButton>
      {decision === "setujui" ? <p className="text-center text-[11px] leading-relaxed text-muted">Nomor surat resmi dibuat otomatis saat disetujui. Keputusan akhir tidak dapat diubah.</p> : null}
    </form>
  );
}
