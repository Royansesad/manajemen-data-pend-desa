"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { Filter, LoaderCircle, MapPin, UsersRound, X } from "lucide-react";
import { VILLAGE_CENTER } from "@/lib/constants";
import { formatNumber } from "@/lib/format";

type Point = { id: string; g: string; h: string; a: number; lat: number; lng: number };
type Detail = { id: string; name: string; nik: string; gender: string; age: number; hamlet: string };
type Focus = { lat: number; lng: number; nama: string } | null;

const GENDER_COLOR: Record<string, string> = { L: "#10392c", P: "#e47752" };

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] ?? ch));
}

function detailHtml(d: Detail): string {
  return `<div style="min-width:190px">
    <div style="font-weight:700;font-size:13px;color:#10392c">${esc(d.name)}</div>
    <div style="color:#67746c;font-size:11px;margin-top:2px">NIK ${esc(d.nik)}</div>
    <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
      <span style="background:#eef2ee;border-radius:999px;padding:2px 8px;font-size:11px">${esc(d.gender)}</span>
      <span style="background:#eef2ee;border-radius:999px;padding:2px 8px;font-size:11px">${d.age} tahun</span>
      <span style="background:#eef2ee;border-radius:999px;padding:2px 8px;font-size:11px">${esc(d.hamlet)}</span>
    </div>
  </div>`;
}

export default function ResidentMapCanvas({ focus }: { focus: Focus }) {
  const [points, setPoints] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [gender, setGender] = useState("");
  const [hamlet, setHamlet] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showPanel, setShowPanel] = useState(true);

  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterRef = useRef<MarkerClusterGroup<L.CircleMarker> | null>(null);
  const focusLayerRef = useRef<L.LayerGroup | null>(null);
  const initialFitDone = useRef(false);
  const detailCache = useRef<Map<string, Detail>>(new Map());

  useEffect(() => {
    let cancelled = false;
    fetch("/api/residents/map", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(res.status === 401 ? "Sesi berakhir. Muat ulang halaman." : "Gagal memuat data peta.");
        const json = await res.json();
        if (!cancelled) setPoints(Array.isArray(json.points) ? json.points : []);
      })
      .catch((err: Error) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refreshKey]);

  // Inisialisasi peta sekali.
  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, {
      center: focus ? [focus.lat, focus.lng] : [VILLAGE_CENTER.lat, VILLAGE_CENTER.lng],
      zoom: focus ? 17 : 13,
      zoomControl: true,
      preferCanvas: true,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const cluster = new MarkerClusterGroup<L.CircleMarker>({
      chunkedLoading: true,
      chunkInterval: 120,
      chunkDelay: 25,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      disableClusteringAtZoom: 18,
    });
    map.addLayer(cluster as unknown as L.Layer);
    mapRef.current = map;
    clusterRef.current = cluster;
    focusLayerRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = null;
      clusterRef.current = null;
      focusLayerRef.current = null;
      initialFitDone.current = false;
    };
  }, [focus]);

  const hamletOptions = useMemo(() => {
    const set = new Set(points.map((p) => p.h).filter(Boolean));
    return [...set].sort();
  }, [points]);

  const filtered = useMemo(() => {
    return points.filter((p) => {
      if (gender && p.g !== gender) return false;
      if (hamlet && p.h !== hamlet) return false;
      return true;
    });
  }, [points, gender, hamlet]);

  const filterActive = Boolean(gender || hamlet);

  // Gambar ulang marker ketika data/filter berubah.
  useEffect(() => {
    const map = mapRef.current;
    const cluster = clusterRef.current;
    if (!map || !cluster) return;
    cluster.clearLayers();
    focusLayerRef.current?.clearLayers();

    const layers: L.CircleMarker[] = [];
    for (const p of filtered) {
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: 5.5,
        color: "#fffdf8",
        weight: 1.2,
        fillColor: GENDER_COLOR[p.g] ?? "#6c8f6f",
        fillOpacity: 0.92,
      });
      marker.bindPopup('<div style="font-size:12px;color:#67746c">Memuat data penduduk…</div>', { minWidth: 190 });
      marker.on("click", () => {
        const cached = detailCache.current.get(p.id);
        if (cached) {
          marker.setPopupContent(detailHtml(cached));
          return;
        }
        fetch(`/api/residents/${p.id}`, { cache: "no-store" })
          .then(async (res) => {
            if (!res.ok) throw new Error("Gagal memuat detail.");
            const detail = (await res.json()) as Detail;
            detailCache.current.set(p.id, detail);
            marker.setPopupContent(detailHtml(detail));
          })
          .catch(() => {
            marker.setPopupContent('<div style="font-size:12px;color:#8f371f">Detail penduduk gagal dimuat.</div>');
          });
      });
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

    if (focus && focusLayerRef.current) {
      const ring = L.circleMarker([focus.lat, focus.lng], {
        radius: 13, color: "#d9f36b", weight: 4, fillColor: "#10392c", fillOpacity: 0.95,
      });
      ring.bindPopup(
        `<div><div style="font-weight:700;color:#10392c;font-size:13px">${esc(focus.nama || "Lokasi penduduk")}</div><div style="color:#67746c;font-size:11px;margin-top:2px">Titik lokasi yang dipilih</div></div>`,
      );
      ring.addTo(focusLayerRef.current);
      map.setView([focus.lat, focus.lng], 17);
      ring.openPopup();
    }
  }, [filtered, points.length, filterActive, focus]);

  const activeFilterCount = [gender, hamlet].filter(Boolean).length;

  return (
    <div className="relative isolate overflow-hidden rounded-[1.25rem] border border-line bg-paper shadow-[0_18px_40px_-30px_rgba(23,35,29,0.45)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 text-sm">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest text-lime"><UsersRound size={16} /></span>
          <span className="font-semibold text-ink">{loading ? "Memuat titik…" : `${formatNumber(filtered.length)} penduduk ditampilkan`}</span>
          {!loading && activeFilterCount > 0 ? <span className="text-xs text-muted">dari {formatNumber(points.length)}</span> : null}
        </div>
        <div className="flex items-center gap-2">
          {focus ? (
            <Link href="/dashboard/peta-penduduk" className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:bg-mist">
              <X size={12} /> Hapus fokus
            </Link>
          ) : null}
          <button
            type="button" onClick={() => setShowPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:bg-mist"
          >
            <Filter size={12} /> Filter {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
          </button>
        </div>
      </div>

      <div className="relative">
        <div ref={mapEl} className="h-[58svh] min-h-[320px] w-full sm:h-[62vh] sm:min-h-[400px] md:h-[68vh] md:min-h-[460px]" />

        {showPanel ? (
          <div className="absolute left-3 top-3 z-[500] max-h-[calc(100%-1.5rem)] w-[min(19rem,calc(100%-1.5rem))] overflow-y-auto rounded-2xl border border-line bg-paper/95 p-3 shadow-[0_18px_40px_-20px_rgba(16,57,44,0.5)] backdrop-blur">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-moss">Filter Peta</p>
              {activeFilterCount > 0 ? (
                <button type="button" onClick={() => { setGender(""); setHamlet(""); }} className="inline-flex items-center gap-1 text-[11px] font-semibold text-clay hover:underline">
                  <X size={11} /> Reset
                </button>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={gender} onChange={(e) => setGender(e.target.value)} className="input-base !py-2 text-xs" aria-label="Filter jenis kelamin">
                <option value="">Semua gender</option>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
              <select value={hamlet} onChange={(e) => setHamlet(e.target.value)} className="input-base !py-2 text-xs" aria-label="Filter dusun">
                <option value="">Semua dusun</option>
                {hamletOptions.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-muted">
              Pencarian nama dan NIK tersedia di halaman Data Penduduk. Klik titik untuk melihat detail penduduk.
            </p>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-forest" /> Laki-laki</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-clay" /> Perempuan</span>
              <span className="inline-flex items-center gap-1.5"><MapPin size={10} /> Klik titik untuk detail</span>
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="absolute inset-0 z-[600] flex items-center justify-center bg-[#e9eee8]/80 backdrop-blur-[2px]">
            <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper px-4 py-3 text-sm font-medium text-ink shadow-lg">
              <LoaderCircle size={16} className="animate-spin text-moss" /> Memuat 25.000 titik penduduk…
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="absolute inset-0 z-[600] flex items-center justify-center bg-[#e9eee8]/90 p-4">
            <div className="max-w-sm rounded-2xl border border-[#f2c9bb] bg-[#fdf1ec] p-5 text-center text-sm text-[#8f371f]">
              <p className="font-semibold">Peta tidak dapat dimuat</p>
              <p className="mt-1 text-xs">{error}</p>
              <button type="button" onClick={() => { setLoading(true); setError(""); setRefreshKey((k) => k + 1); }} className="mt-3 rounded-lg bg-forest px-3 py-1.5 text-xs font-semibold text-white">Coba lagi</button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
