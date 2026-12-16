import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Sistem Informasi Desa Sukamaju",
    template: "%s · Desa Sukamaju",
  },
  description:
    "Sistem manajemen data penduduk, surat, berita, dan aset Desa Sukamaju. Data terenkripsi dan dikelola dengan aman.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-bone text-ink">{children}</body>
    </html>
  );
}
