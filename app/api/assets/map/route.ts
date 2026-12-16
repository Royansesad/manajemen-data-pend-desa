import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getAssetMapPoints } from "@/lib/data/assets";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (!can(user.role, "assets.view")) return Response.json({ error: "Akses ditolak." }, { status: 403 });
  try {
    const points = await getAssetMapPoints();
    return Response.json(
      { points, generatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    console.error("[api/assets/map]", err instanceof Error ? err.message : err);
    return Response.json({ error: "Gagal memuat titik aset." }, { status: 500 });
  }
}
