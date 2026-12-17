import { Suspense } from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, ShieldCheck, UserCheck, UserCog, UsersRound } from "lucide-react";
import { DeleteForm } from "@/components/action-forms";
import { Alert, Badge, Card, EmptyState, PageHeader, PageSkeleton } from "@/components/ui";
import { deleteUser } from "@/lib/actions/users";
import { requirePermission } from "@/lib/auth";
import { can, ROLE_LABELS, ROLES, type Role } from "@/lib/constants";
import { getUserStats, listUsers } from "@/lib/data/users";
import { formatDate, formatNumber, initials } from "@/lib/format";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UsersContent searchParams={searchParams} />
    </Suspense>
  );
}

const MESSAGES: Record<string, string> = {
  ditambahkan: "Akun pengguna baru berhasil dibuat.",
  diperbarui: "Perubahan akun pengguna berhasil disimpan.",
  dihapus: "Akun pengguna berhasil dihapus.",
};

const ROLE_TONE: Record<Role, "green" | "blue" | "amber"> = { super_admin: "green", admin: "blue", petugas: "amber" };

function roleCardIcon(role: Role) {
  return role === "super_admin" ? ShieldCheck : role === "admin" ? UserCog : UserCheck;
}

async function UsersContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const actor = await requirePermission("users.view");
  const [users, stats] = await Promise.all([listUsers(), getUserStats()]);
  const pesan = typeof sp.pesan === "string" ? sp.pesan : "";
  const canManage = can(actor.role, "users.manage");
  const activeSuperAdmins = users.filter((u) => u.role === "super_admin" && u.isActive).length;

  return (
    <div>
      <PageHeader
        eyebrow="Administrasi Sistem"
        title="Pengguna & Hak Akses"
        description="Kelola akun perangkat desa dan atur peran akses: Super Admin, Admin, dan Petugas. Setiap tindakan tercatat di jejak audit."
        actions={
          canManage ? (
            <Link href="/dashboard/pengguna/baru" className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)] transition hover:bg-forest-deep">
              <Plus size={16} /> Tambah Pengguna
            </Link>
          ) : null
        }
      />

      {pesan && MESSAGES[pesan] ? <Alert tone="success" className="mb-5">{MESSAGES[pesan]}</Alert> : null}
      {!canManage ? (
        <Alert tone="info" className="mb-5">
          Anda masuk sebagai <strong>{ROLE_LABELS[actor.role]}</strong>. Daftar pengguna dapat dilihat, tetapi penambahan dan perubahan akun hanya dapat dilakukan oleh Super Admin.
        </Alert>
      ) : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Card className="hero-grain p-4 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">Total Akun</p>
          <p className="mt-2 font-display text-3xl font-semibold leading-none">{formatNumber(stats.total)}</p>
          <p className="mt-2 text-[11px] text-white/55">{formatNumber(stats.active)} akun aktif</p>
        </Card>
        {ROLES.map((r) => {
          const Icon = roleCardIcon(r);
          return (
            <Card key={r} className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{ROLE_LABELS[r]}</p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-mist text-moss"><Icon size={14} /></span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold leading-none text-forest-deep">{formatNumber(stats[r])}</p>
              <p className="mt-2 text-[11px] text-muted">akun terdaftar</p>
            </Card>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mist text-moss"><UsersRound size={16} /></span>
            <div>
              <p className="text-sm font-semibold text-ink">Daftar Pengguna</p>
              <p className="text-[11px] text-muted">Nama dan email ditampilkan hasil dekripsi di server</p>
            </div>
          </div>
        </div>

        {users.length === 0 ? (
          <EmptyState title="Belum ada pengguna" description="Tambahkan akun perangkat desa untuk mulai bekerja." />
        ) : (
          <>
            <div className="divide-y divide-line/70 md:hidden">
              {users.map((u) => {
                const isSelf = u.id === actor.id;
                const isLastActiveSuper = u.role === "super_admin" && u.isActive && activeSuperAdmins <= 1;
                return (
                  <div key={u.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold ${u.isActive ? "bg-forest text-lime" : "bg-mist text-muted"}`}>{initials(u.name)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">{u.name} {isSelf ? <span className="rounded-full bg-mist px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-moss">Anda</span> : null}</p>
                        <p className="mt-0.5 truncate text-[11px] text-muted">{u.email}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <Badge tone={ROLE_TONE[u.role]}>{u.roleLabel}</Badge>
                          <Badge tone={u.isActive ? "green" : "red"}><span className={`h-1.5 w-1.5 rounded-full ${u.isActive ? "bg-[#3c8a5d]" : "bg-clay"}`} />{u.isActive ? "Aktif" : "Nonaktif"}</Badge>
                        </div>
                        <p className="mt-2 text-[11px] text-muted">Login terakhir: {u.lastLoginAt ? formatDate(u.lastLoginAt, true) : "Belum pernah"}</p>
                        <p className="mt-0.5 text-[11px] text-muted">Dibuat {formatDate(u.createdAt)}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-end gap-1 border-t border-line/60 pt-2">
                      {canManage ? (
                        <Link href={`/dashboard/pengguna/${u.id}/edit`} title="Ubah akun" aria-label={`Ubah akun ${u.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"><Pencil size={15} /></Link>
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg text-muted/40" title="Hanya dapat dilihat"><Eye size={15} /></span>
                      )}
                      {canManage && !isSelf && !isLastActiveSuper ? (
                        <DeleteForm action={deleteUser.bind(null, u.id)} confirmMessage={`Hapus akun "${u.name}" (${u.email})? Tindakan ini tidak dapat dibatalkan.`} label={`Hapus akun ${u.name}`} compact />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-[#faf8f3] text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <th className="px-5 py-3 sm:px-6">Pengguna</th>
                  <th className="px-4 py-3">Peran</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Login Terakhir</th>
                  <th className="px-4 py-3">Dibuat</th>
                  <th className="px-5 py-3 text-right sm:px-6">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {users.map((u) => {
                  const isSelf = u.id === actor.id;
                  const isLastActiveSuper = u.role === "super_admin" && u.isActive && activeSuperAdmins <= 1;
                  return (
                    <tr key={u.id} className="transition hover:bg-[#fbf9f4]">
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-3">
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold ${u.isActive ? "bg-forest text-lime" : "bg-mist text-muted"}`}>{initials(u.name)}</span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-semibold text-ink">{u.name} {isSelf ? <span className="rounded-full bg-mist px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-moss">Anda</span> : null}</p>
                            <p className="mt-0.5 truncate text-[11px] text-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><Badge tone={ROLE_TONE[u.role]}>{u.roleLabel}</Badge></td>
                      <td className="px-4 py-3.5"><Badge tone={u.isActive ? "green" : "red"}><span className={`h-1.5 w-1.5 rounded-full ${u.isActive ? "bg-[#3c8a5d]" : "bg-clay"}`} />{u.isActive ? "Aktif" : "Nonaktif"}</Badge></td>
                      <td className="px-4 py-3.5 text-[12px] text-muted">{u.lastLoginAt ? formatDate(u.lastLoginAt, true) : "Belum pernah"}</td>
                      <td className="px-4 py-3.5 text-[12px] text-muted">{formatDate(u.createdAt)}</td>
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center justify-end gap-1">
                          {canManage ? (
                            <Link href={`/dashboard/pengguna/${u.id}/edit`} title="Ubah akun" aria-label={`Ubah akun ${u.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-mist hover:text-ink"><Pencil size={14} /></Link>
                          ) : (
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg text-muted/40" title="Hanya dapat dilihat"><Eye size={14} /></span>
                          )}
                          {canManage && !isSelf && !isLastActiveSuper ? (
                            <DeleteForm action={deleteUser.bind(null, u.id)} confirmMessage={`Hapus akun "${u.name}" (${u.email})? Tindakan ini tidak dapat dibatalkan.`} label={`Hapus akun ${u.name}`} compact />
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {ROLES.map((r) => {
          const Icon = roleCardIcon(r);
          return (
            <Card key={r} className="p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-moss"><Icon size={17} /></span>
                <h3 className="font-display text-lg font-semibold text-forest-deep">{ROLE_LABELS[r]}</h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-muted">{roleDescription(r)}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function roleDescription(role: Role): string {
  const map: Record<Role, string> = {
    super_admin: "Akses penuh ke seluruh modul, termasuk membuat, mengubah, menonaktifkan, dan menghapus akun pengguna serta mengatur peran.",
    admin: "Mengelola penduduk, menyetujui atau menolak surat, mempublikasikan berita, mengelola aset, dan melihat daftar pengguna.",
    petugas: "Mendata penduduk, mengajukan dan memproses surat, mencatat aset, serta menulis draf berita. Tidak dapat menghapus data atau memutuskan surat.",
  };
  return map[role];
}
