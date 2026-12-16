import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { UserForm } from "@/components/UserForm";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";

export default function NewUserPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewUserContent />
    </Suspense>
  );
}

async function NewUserContent() {
  await requirePermission("users.manage");
  return (
    <div>
      <PageHeader
        eyebrow="Pengguna & Hak Akses"
        title="Tambah Pengguna"
        description="Buat akun untuk perangkat desa dan tentukan perannya. Kata sandi disimpan sebagai hash bcrypt, bukan teks biasa."
        actions={<Link href="/dashboard/pengguna" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"><ArrowLeft size={16} /> Kembali</Link>}
      />
      <UserForm mode="create" />
    </div>
  );
}
