"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { Filter, LoaderCircle, PackageOpen, Search, X } from "lucide-react";
import { ASSET_CATEGORIES, ASSET_CONDITIONS, VILLAGE_CENTER } from "@/lib/constants";
import { formatNumber } from "@/lib/format";

type Point = {
  id: string; name: string; code: string; category: string; condition: string;
  conditionLabel: string; quantity: number; unit: string; locationName: string; lat: number; lng: number;
};

const CONDITION_COLOR: Record<string, string> = { baik: "#2f6b54", rusak_ringan: "#d9a53a", rusak_berat: "#e47752" };

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] ?? ch));
}

export default function AssetMapCanvas() {
  const [points, setPoints] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showPanel, setShowPanel] = useState(true);

  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterRef = useRef<MarkerClusterGroup<L.CircleMarker> | null>(null);
  const initialFitDone = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/assets/map", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(res.status === 401 ? "Sesi berakhir. Muat ulang halaman." : "Gagal memuat data peta aset.");
        const json = await res.json();
        if (!cancelled) setPoints(Array.isArray(json.points) ? json.points : []);
      })
      .catch((err: Error) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refreshKey]);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, { center: [VILLAGE_CENTER.lat, VILLAGE_CENTER.lng], zoom: 13, preferCanvas: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const cluster = new MarkerClusterGroup<L.CircleMarker>({
      chunkedLoading: true, chunkInterval: 120, chunkDelay: 25, maxClusterRadius: 52,
      spiderfyOnMaxZoom: true, showCoverageOnHover: false, disableClusteringAtZoom: 18,
    });
    map.addLayer(cluster as unknown as L.Layer);
    mapRef.current = map;
    clusterRef.current = cluster;
    return () => {
      map.remove();
      mapRef.current = null;
      clusterRef.current = null;
      initialFitDone.current = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(points.map((p) => p.category).filter(Boolean));
    return [...set].sort((a, b) => ASSET_CATEGORIES.indexOf(a as typeof ASSET_CATEGORIES[number]) - ASSET_CATEGORIES.indexOf(b as typeof ASSET_CATEGORIES[number]));
  }, [points]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return points.filter((p) => {
      if (category && p.category !== category) return false;
      if (condition && p.condition !== condition) return false;
      if (term && !p.name.toLowerCase().includes(term) && !p.code.toLowerCase().includes(term) && !p.locationName.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [points, q, category, condition]);

  const filterActive = Boolean(q.trim() || category || condition);

  useEffect(() => {
    const map = mapRef.current;
    const cluster = clusterRef.current;
    if (!map || !cluster) return;
    cluster.clearLayers();
    const layers: L.CircleMarker[] = [];
    for (const p of filtered) {
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: Math.min(11, 5 + Math.log2(Math.max(1, p.quantity))),
        color: "#fffdf8", weight: 1.3, fillColor: CONDITION_COLOR[p.condition] ?? "#6c8f6f", fillOpacity: 0.92,
      });
      marker.bindPopup(
        `<div style="min-width:200px">
          <div style="font-family:monospace;font-size:10px;color:#67746c">${esc(p.code)}</div>
          <div style="font-weight:700;font-size:13px;color:#10392c;margin-top:2px">${esc(p.name)}</div>
          <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
            <span style="background:#eef2ee;border-radius:999px;padding:2px 8px;font-size:11px">${esc(p.category)}</span>
            <span style="background:#eef2ee;border-radius:999px;padding:2px 8px;font-size:11px">${formatNumber(p.quantity)} ${esc(p.unit)}</span>
            <span style="background:#eef2ee;border-radius:999px;padding:2px 8px;font-size:11px">${esc(p.conditionLabel)}</span>
          </div>
          <div style="color:#67746c;font-size:11px;margin-top:8px">${esc(p.locationName)}</div>
        </div>`,
      );
      layers.push(marker);
    }
    cluster.addLayers(layers);
    const bounds = L.latLngBounds(filtered.map((p) => [p.lat, p.lng] as [number, number]));
    if (filterActive && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
    } else if (!initialFitDone.current && bounds.isValid()) {
      initialFitDone.current = true;
      map.fitBounds(bounds, { padding: [28, 28] });
    }
  }, [filtered, points.length, filterActive]);

  const activeFilterCount = [q.trim(), category, condition].filter(Boolean).length;

  return (
    <div className="relative isolate overflow-hidden rounded-[1.25rem] border border-line bg-paper shadow-[0_18px_40px_-30px_rgba(23,35,29,0.45)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 text-sm">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-lime"><PackageOpen size={16} /></span>
          <span className="font-semibold text-ink">{loading ? "Memuat titik aset…" : `${formatNumber(filtered.length)} aset ditampilkan`}</span>
          {!loading && activeFilterCount > 0 ? <span className="text-xs text-muted">dari {formatNumber(points.length)}</span> : null}
        </div>
        <button type="button" onClick={() => setShowPanel((v) => !v)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:bg-mist">
          <Filter size={12} /> Filter {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
        </button>
      </div>

      <div className="relative">
        <div ref={mapEl} className="h-[58svh] min-h-[320px] w-full sm:h-[62vh] sm:min-h-[400px] md:h-[68vh] md:min-h-[460px]" />

        {showPanel ? (
          <div className="absolute left-3 top-3 z-[500] max-h-[calc(100%-1.5rem)] w-[min(19rem,calc(100%-1.5rem))] overflow-y-auto rounded-2xl border border-line bg-paper/95 p-3 shadow-[0_18px_40px_-20px_rgba(16,57,44,0.5)] backdrop-blur">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-moss">Filter Peta Aset</p>
              {activeFilterCount > 0 ? (
                <button type="button" onClick={() => { setQ(""); setCategory(""); setCondition(""); }} className="inline-flex items-center gap-1 text-[11px] font-semibold text-clay hover:underline">
                  <X size={11} /> Reset
                </button>
              ) : null}
            </div>
            <div className="relative mb-2">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, kode, atau lokasi…" className="input-base !py-2 !pl-9 text-xs" aria-label="Cari aset di peta" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-base !py-2 text-xs" aria-label="Filter kategori aset">
                <option value="">Semua kategori</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={condition} onChange={(e) => setCondition(e.target.value)} className="input-base !py-2 text-xs" aria-label="Filter kondisi aset">
                <option value="">Semua kondisi</option>
                {ASSET_CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: CONDITION_COLOR.baik }} /> Baik</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: CONDITION_COLOR.rusak_ringan }} /> Rusak ringan</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: CONDITION_COLOR.rusak_berat }} /> Rusak berat</span>
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="absolute inset-0 z-[600] flex items-center justify-center bg-[#e9eee8]/80 backdrop-blur-[2px]">
            <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper px-4 py-3 text-sm font-medium text-ink shadow-lg">
              <LoaderCircle size={16} className="animate-spin text-moss" /> Memuat titik aset desa…
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="absolute inset-0 z-[600] flex items-center justify-center bg-[#e9eee8]/90 p-4">
            <div className="max-w-sm rounded-2xl border border-[#f2c9bb] bg-[#fdf1ec] p-5 text-center text-sm text-[#8f371f]">
              <p className="font-semibold">Peta aset tidak dapat dimuat</p>
              <p className="mt-1 text-xs">{error}</p>
              <button type="button" onClick={() => { setLoading(true); setError(""); setRefreshKey((k) => k + 1); }} className="mt-3 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-white">Coba lagi</button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
