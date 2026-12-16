import { Suspense, type ReactNode } from "react";
import { AppFrame } from "@/components/AppFrame";
import { requireUser } from "@/lib/auth";

async function Gate({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <AppFrame user={user}>{children}</AppFrame>;
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bone">
      <div className="flex items-center gap-3 text-sm font-medium text-muted">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-forest/20 border-t-forest" />
        Menyiapkan ruang kerja…
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
