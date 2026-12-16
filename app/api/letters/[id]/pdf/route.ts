import { getCurrentUser, logActivity } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getLetterForPdf } from "@/lib/data/letters";
import { isUuid } from "@/lib/db";
import { generateLetterPdf } from "@/lib/pdf";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Sesi tidak valid. Silakan masuk kembali.", { status: 401 });
  if (!can(user.role, "letters.view")) return new Response("Akses ditolak.", { status: 403 });
  const { id } = await ctx.params;
  if (!isUuid(id)) return new Response("Surat tidak ditemukan.", { status: 404 });
  const letter = await getLetterForPdf(id);
  if (!letter) return new Response("Surat tidak ditemukan.", { status: 404 });
  if (letter.status !== "disetujui") {
    return new Response("Surat belum disetujui sehingga belum dapat dicetak.", { status: 409 });
  }
  try {
    const pdf = await generateLetterPdf(letter);
    await logActivity({ userId: user.id, actorName: user.name, action: "print", entity: "letter", entityId: id, detail: `Mencetak PDF surat ${letter.ticketCode}` });
    const filename = `surat-${letter.type}-${letter.ticketCode}.pdf`;
    return new Response(Buffer.from(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(pdf.length),
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[pdf]", err instanceof Error ? err.message : err);
    return new Response("Gagal membuat dokumen PDF.", { status: 500 });
  }
}
