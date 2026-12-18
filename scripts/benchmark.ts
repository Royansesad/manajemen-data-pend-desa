/**
 * Benchmark baca data terenkripsi pada dataset dummy besar.
 * Jalankan: npm run db:benchmark
 */
import { performance } from "node:perf_hooks";

type Result = { name: string; ms: number; detail: string };

async function measure(name: string, fn: () => Promise<string>): Promise<Result> {
  const start = performance.now();
  const detail = await fn();
  const ms = performance.now() - start;
  return { name, ms, detail };
}

async function main() {
  process.loadEnvFile(".env.local");
  const { query } = await import("../lib/db");
  const { listResidents, getResidentGroups, getResidentMapPoints, getResidentStatsSummary } = await import("../lib/data/residents");
  const { listLetters } = await import("../lib/data/letters");
  const { listPublicNews } = await import("../lib/data/news");
  const { listAssets, getAssetMapPoints } = await import("../lib/data/assets");
  const { getDashboardData } = await import("../lib/data/dashboard");

  console.log("Benchmark dataset terenkripsi Desa Sukamaju\n");

  const counts = await query<{ residents: number; letters: number; news: number; assets: number; asset_history: number; media: number; users: number }>(
    `SELECT (SELECT COUNT(*) FROM residents)::int AS residents,
            (SELECT COUNT(*) FROM letters)::int AS letters,
            (SELECT COUNT(*) FROM news)::int AS news,
            (SELECT COUNT(*) FROM assets)::int AS assets,
            (SELECT COUNT(*) FROM asset_history)::int AS asset_history,
            (SELECT COUNT(*) FROM media_files)::int AS media,
            (SELECT COUNT(*) FROM users)::int AS users`,
  );
  console.log("Jumlah data:", counts[0], "\n");

  const results: Result[] = [];
  results.push(await measure("Penduduk: daftar halaman 1", async () => {
    const r = await listResidents({ page: 1 });
    return `${r.items.length} baris dari ${r.total} (${r.totalPages} halaman)`;
  }));
  results.push(await measure("Penduduk: cari 'Ahmad'", async () => {
    const r = await listResidents({ q: "Ahmad", page: 1 });
    return `${r.items.length} baris dari ${r.total}`;
  }));
  results.push(await measure("Penduduk: filter gender+dusun+usia", async () => {
    const r = await listResidents({ gender: "Perempuan", hamlet: "Dusun Sukamaju", age: "dewasa", page: 1 });
    return `${r.items.length} baris dari ${r.total}`;
  }));
  results.push(await measure("Penduduk: halaman 500", async () => {
    const r = await listResidents({ page: 500 });
    return `${r.items.length} baris, halaman ${r.page}/${r.totalPages}`;
  }));
  results.push(await measure("Penduduk: ringkasan statistik", async () => {
    const s = await getResidentStatsSummary();
    return `${s.total} penduduk, ${s.kk} KK`;
  }));
  results.push(await measure("Penduduk: analisis kelompok (agregasi FILTER + GROUP BY pekerjaan)", async () => {
    const g = await getResidentGroups();
    return `${g.occupation.length} kelompok pekerjaan`;
  }));
  results.push(await measure("Penduduk: titik peta (25.000)", async () => {
    const p = await getResidentMapPoints();
    return `${p.length} titik`;
  }));
  results.push(await measure("Surat: daftar halaman 1", async () => {
    const r = await listLetters({ page: 1 });
    return `${r.items.length} baris dari ${r.total}`;
  }));
  results.push(await measure("Surat: filter status disetujui", async () => {
    const r = await listLetters({ status: "disetujui", page: 1 });
    return `${r.items.length} baris dari ${r.total}`;
  }));
  results.push(await measure("Berita publik: daftar", async () => {
    const r = await listPublicNews({ page: 1 });
    return `${r.items.length} baris dari ${r.total}`;
  }));
  results.push(await measure("Aset: daftar halaman 1", async () => {
    const r = await listAssets({ page: 1 });
    return `${r.items.length} baris dari ${r.total}`;
  }));
  results.push(await measure("Aset: cari 'Jalan'", async () => {
    const r = await listAssets({ q: "Jalan", page: 1 });
    return `${r.items.length} baris dari ${r.total}`;
  }));
  results.push(await measure("Aset: titik peta", async () => {
    const p = await getAssetMapPoints();
    return `${p.length} titik`;
  }));
  results.push(await measure("Dashboard: agregasi lengkap", async () => {
    const d = await getDashboardData();
    return `${d.population.total} penduduk, ${d.letters.total} surat, ${d.assets.total} aset`;
  }));

  const nameWidth = Math.max(...results.map((r) => r.name.length));
  for (const r of results) {
    console.log(`${r.name.padEnd(nameWidth)}  ${r.ms.toFixed(0).padStart(6)} ms  ${r.detail}`);
  }
  const total = results.reduce((sum, r) => sum + r.ms, 0);
  console.log(`\nTotal ${results.length} operasi: ${(total / 1000).toFixed(1)} detik`);
  console.log("Catatan: waktu termasuk latensi jaringan ke Neon PostgreSQL dari mesin ini.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
