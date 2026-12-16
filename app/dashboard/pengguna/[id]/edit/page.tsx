import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { UserForm, type UserFormValues } from "@/components/UserForm";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { getUserById } from "@/lib/data/users";
import { isUuid } from "@/lib/db";

type Params = Promise<{ id: string }>;

export default function EditUserPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditUserContent params={params} />
    </Suspense>
  );
}

async function EditUserContent({ params }: { params: Params }) {
  const { id } = await params;
  const actor = await requirePermission("users.manage");
  if (!isUuid(id)) notFound();
  const user = await getUserById(id);
  if (!user) notFound();
  const initial: UserFormValues = { name: user.name, email: user.email, role: user.role, isActive: user.isActive };

  return (
    <div>
      <PageHeader
        eyebrow="Pengguna & Hak Akses"
        title="Ubah Akun Pengguna"
        description={`Memperbarui akun ${user.name} (${user.email}).`}
        actions={<Link href="/dashboard/pengguna" className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-mist"><ArrowLeft size={16} /> Kembali</Link>}
      />
      <UserForm mode="edit" id={id} initial={initial} isSelf={id === actor.id} />
    </div>
  );
}
