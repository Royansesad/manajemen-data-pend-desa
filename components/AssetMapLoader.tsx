"use client";

import dynamic from "next/dynamic";

const AssetMapCanvas = dynamic(() => import("./AssetMapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[58svh] min-h-[320px] items-center justify-center rounded-[1.25rem] border border-line bg-[#e9eee8] sm:h-[62vh] sm:min-h-[400px] md:h-[68vh] md:min-h-[460px]">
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
