import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { decryptBuffer } from "@/lib/crypto";
import { isUuid, query } from "@/lib/db";
import { getEncryptedObject } from "@/lib/storage";

type MediaRow = {
  id: string;
  stored_name: string;
  mime_type: string;
  is_public: boolean;
  purpose: string;
};

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return new Response("Gambar tidak ditemukan.", { status: 404 });

  let media: MediaRow | undefined;
  try {
    const rows = await query<MediaRow>(
      `SELECT id, stored_name, mime_type, is_public, purpose FROM media_files WHERE id = $1 LIMIT 1`,
      [id],
    );
    media = rows[0];
  } catch (err) {
    console.error("[media] query error:", err instanceof Error ? err.message : err);
    return new Response("Gambar tidak dapat dimuat.", { status: 500 });
  }
  if (!media) return new Response("Gambar tidak ditemukan.", { status: 404 });

  let publicAccess = false;
  if (media.is_public && media.purpose === "news") {
    const published = await query<{ ok: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM news WHERE cover_media_id = $1 AND status = 'published') AS ok`,
      [media.id],
    );
    publicAccess = published[0]?.ok === true;
  }

  if (!publicAccess) {
    const user = await getCurrentUser();
    if (!user || !can(user.role, "news.view")) return new Response("Gambar tidak ditemukan.", { status: 404 });
  }

  try {
    const encrypted = await getEncryptedObject(media.stored_name);
    const bytes = decryptBuffer(encrypted);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": media.mime_type,
        "Content-Length": String(bytes.length),
        "Content-Disposition": `inline; filename="${media.stored_name}"`,
        "Cache-Control": publicAccess ? "public, max-age=60, s-maxage=60" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch (err) {
    const name = err && typeof err === "object" && "name" in err ? String((err as { name?: unknown }).name) : "";
    if (name === "NoSuchKey" || name === "NotFound") {
      return new Response("Gambar tidak ditemukan.", { status: 404 });
    }
    console.error("[media] load/decrypt error:", err instanceof Error ? err.message : err);
    return new Response("Gambar tidak dapat dimuat.", { status: 500 });
  }
}
