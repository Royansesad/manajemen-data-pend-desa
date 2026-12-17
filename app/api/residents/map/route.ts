import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getResidentMapView } from "@/lib/data/residents";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function parseBounds(raw: string | null) {
  const world = { west: -180, south: -90, east: 180, north: 90 };
  if (!raw) return world;
  const parts = raw.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return world;
  const west = clamp(parts[0], -180, 180);
  const south = clamp(parts[1], -90, 90);
  const east = clamp(parts[2], -180, 180);
  const north = clamp(parts[3], -90, 90);
  if (west >= east || south >= north) return world;
  return { west, south, east, north };
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (!can(user.role, "residents.view")) return Response.json({ error: "Akses ditolak." }, { status: 403 });
  try {
    const sp = new URL(request.url).searchParams;
    const zoom = Number(sp.get("zoom"));
    const view = await getResidentMapView({
      bounds: parseBounds(sp.get("bbox")),
      zoom: Number.isFinite(zoom) && zoom > 0 ? zoom : 13,
      gender: sp.get("gender") ?? undefined,
      hamlet: sp.get("hamlet") ?? undefined,
    });
    return Response.json(
      { ...view, generatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    console.error("[api/residents/map]", err instanceof Error ? err.message : err);
    return Response.json({ error: "Gagal memuat titik penduduk." }, { status: 500 });
  }
}
