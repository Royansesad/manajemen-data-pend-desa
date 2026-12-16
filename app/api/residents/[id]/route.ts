import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getResidentMapDetail } from "@/lib/data/residents";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sesi tidak valid." }, { status: 401 });
  if (!can(user.role, "residents.view")) return Response.json({ error: "Akses ditolak." }, { status: 403 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "ID tidak valid." }, { status: 400 });
  try {
    const detail = await getResidentMapDetail(id);
    if (!detail) return Response.json({ error: "Penduduk tidak ditemukan." }, { status: 404 });
    return Response.json(detail, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("[api/residents/detail]", err instanceof Error ? err.message : err);
    return Response.json({ error: "Gagal memuat detail penduduk." }, { status: 500 });
  }
}
