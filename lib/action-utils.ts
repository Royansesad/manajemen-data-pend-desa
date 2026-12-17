export function pgCode(err: unknown): string | undefined {
  if (err && typeof err === "object" && "code" in err) return String((err as { code?: unknown }).code ?? "");
  return undefined;
}

/** Hanya pesan yang aman (buatan aplikasi) yang dikembalikan ke pengguna. */
export function safeActionMessage(err: unknown, fallback = "Terjadi kesalahan pada server. Coba beberapa saat lagi."): string {
  if (err instanceof Error && /^(Sesi|Anda tidak|Data|Kode|Email|Surat|Pengguna|Akun|Berkas|Gambar|Kata sandi|Penyimpanan)/.test(err.message)) {
    return err.message;
  }
  console.error("[action]", err instanceof Error ? err.message : err);
  return fallback;
}
