import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getResidentMapPoints } from "@/lib/data/residents";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (!can(user.role, "residents.view")) return Response.json({ error: "Akses ditolak." }, { status: 403 });
  try {
    const points = await getResidentMapPoints();
    return Response.json(
      { points, generatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    console.error("[api/residents/map]", err instanceof Error ? err.message : err);
    return Response.json({ error: "Gagal memuat titik penduduk." }, { status: 500 });
  }
}
