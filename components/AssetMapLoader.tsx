"use client";

import dynamic from "next/dynamic";

const AssetMapCanvas = dynamic(() => import("./AssetMapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[68vh] min-h-[460px] items-center justify-center rounded-[1.25rem] border border-line bg-[#e9eee8]">
      <div className="flex items-center gap-2.5 text-sm font-medium text-muted">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-forest/20 border-t-forest" />
        Memuat peta aset desa…
      </div>
    </div>
  ),
});

export function AssetMapLoader() {
  return <AssetMapCanvas />;
}
