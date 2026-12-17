import { Suspense } from "react";
import { BriefcaseBusiness, GraduationCap, HeartHandshake, Home, MapPinned, UsersRound } from "lucide-react";
import { AgeBarChart, GenderDonut, HorizontalBars, MultiBarList } from "@/components/charts";
import { ResidentTabs } from "@/components/ResidentTabs";
import { Card, PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getResidentGroups } from "@/lib/data/residents";
import { formatNumber } from "@/lib/format";

export default function ResidentGroupsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResidentGroupsContent />
    </Suspense>
  );
}

function Panel({ title, subtitle, icon: Icon, children }: { title: string; subtitle: string; icon: typeof UsersRound; children: React.ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-forest-deep">{title}</h2>
          <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mist text-moss"><Icon size={17} /></span>
      </div>
      {children}
    </Card>
  );
}

async function ResidentGroupsContent() {
  await requirePermission("residents.view");
  const g = await getResidentGroups();
  const male = g.gender.find((x) => x.label === "Laki-laki")?.count ?? 0;
  const female = g.gender.find((x) => x.label === "Perempuan")?.count ?? 0;
  const productive = g.age.find((a) => a.label.startsWith("Dewasa"))?.total ?? 0;
  const dependency = g.total > 0 ? (((g.total - productive) / g.total) * 100).toFixed(1) : "0";
  const topOccupation = g.occupation[0];

  return (
    <div>
      <PageHeader
        eyebrow="Kependudukan"
        title="Analisis & Pengelompokan Penduduk"
        description="Kelompokkan penduduk berdasarkan jenis kelamin, usia, pekerjaan, pendidikan, agama, dan wilayah dusun untuk mendukung perencanaan pembangunan desa."
      />
      <ResidentTabs />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Penduduk", value: formatNumber(g.total), note: "jiwa terdata", icon: UsersRound },
          { label: "Laki-laki / Perempuan", value: `${formatNumber(male)} / ${formatNumber(female)}`, note: genderRatio(male, female), icon: HeartHandshake },
          { label: "Usia Produktif (25–59)", value: formatNumber(productive), note: `${((productive / Math.max(g.total, 1)) * 100).toFixed(1)}% dari total penduduk`, icon: BriefcaseBusiness },
          { label: "Rasio Non-Produktif", value: `${dependency}%`, note: "anak, remaja, dan lansia", icon: GraduationCap },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{s.label}</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mist text-moss"><Icon size={16} /></span>
              </div>
              <p className="mt-3 break-words font-display text-[1.5rem] font-semibold leading-none tracking-[-0.02em] text-forest-deep sm:text-[1.8rem]">{s.value}</p>
              <p className="mt-2 text-xs text-muted">{s.note}</p>
            </Card>
          );
        })}
      </div>

      <div className="mb-5 grid gap-5 xl:grid-cols-[1fr_1.45fr]">
        <Panel title="Berdasarkan Jenis Kelamin" subtitle="Perbandingan jumlah laki-laki dan perempuan" icon={UsersRound}>
          <GenderDonut male={male} female={female} size={170} />
        </Panel>
        <Panel title="Berdasarkan Kelompok Usia" subtitle="Jumlah penduduk per kelompok usia dan jenis kelamin" icon={GraduationCap}>
          <AgeBarChart data={g.age.map((a) => ({ label: a.label, male: a.male, female: a.female }))} />
        </Panel>
      </div>

      <div className="mb-5 grid gap-5 xl:grid-cols-2">
        <Panel title="Berdasarkan Pekerjaan" subtitle={`${g.occupation.length} jenis pekerjaan · menampilkan 10 teratas`} icon={BriefcaseBusiness}>
          <HorizontalBars data={g.occupation} showRank maxItems={10} suffix="jiwa" />
          {topOccupation ? <p className="mt-4 rounded-xl bg-[#f7f5ef] px-3.5 py-3 text-xs leading-relaxed text-muted">Mata pencaharian terbanyak adalah <span className="font-semibold text-ink">{topOccupation.label}</span> dengan <span className="font-semibold text-ink">{formatNumber(topOccupation.count)} jiwa</span> ({((topOccupation.count / Math.max(g.total, 1)) * 100).toFixed(1)}%).</p> : null}
        </Panel>
        <Panel title="Berdasarkan Pendidikan" subtitle="Pendidikan terakhir yang tercatat" icon={GraduationCap}>
          <MultiBarList items={g.education} />
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-4">
        <Panel title="Berdasarkan Agama" subtitle="Komposisi pemeluk agama" icon={HeartHandshake}>
          <MultiBarList items={g.religion.filter((x) => x.count > 0)} />
        </Panel>
        <Panel title="Berdasarkan Wilayah" subtitle="Sebaran penduduk per dusun" icon={MapPinned}>
          <HorizontalBars data={g.hamlet} color="moss" />
        </Panel>
        <Panel title="Status Perkawinan" subtitle="Kelompok status perkawinan" icon={Home}>
          <MultiBarList items={g.marital} />
        </Panel>
        <Panel title="Status Kependudukan" subtitle="Penduduk tetap dan sementara" icon={Home}>
          <MultiBarList items={g.residency} />
        </Panel>
      </div>
    </div>
  );
}

function genderRatio(male: number, female: number): string {
  if (female === 0) return "tidak tersedia";
  return `${(male / female).toFixed(2)} laki-laki per perempuan`;
}
