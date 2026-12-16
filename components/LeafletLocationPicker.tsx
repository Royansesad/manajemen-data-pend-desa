"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function pinIcon(): L.DivIcon {
  return L.divIcon({
    className: "location-pin",
    html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#10392c;border:3px solid #d9f36b;box-shadow:0 8px 16px -6px rgba(16,57,44,.65)"><span style="display:block;width:9px;height:9px;border-radius:50%;background:#d9f36b;margin:7px 0 0 7px"></span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
}

function ClickCatcher({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const center = map.getCenter();
    if (Math.abs(center.lat - lat) > 0.00001 || Math.abs(center.lng - lng) > 0.00001) {
      map.setView([lat, lng], map.getZoom(), { animate: true });
    }
  }, [lat, lng, map]);
  return null;
}

export default function LeafletLocationPicker({
  lat, lng, onChange,
}: {
  lat: number; lng: number; onChange: (next: { lat: number; lng: number }) => void;
}) {
  const icon = useMemo(() => pinIcon(), []);
  const safeLat = Number.isFinite(lat) ? lat : -6.6972;
  const safeLng = Number.isFinite(lng) ? lng : 106.9328;

  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <MapContainer center={[safeLat, safeLng]} zoom={15} scrollWheelZoom className="h-72 w-full" attributionControl={false}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <Marker
          position={[safeLat, safeLng]}
          icon={icon}
          draggable
          eventHandlers={{
            dragend(e) {
              const p = e.target.getLatLng();
              onChange({ lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) });
            },
          }}
        />
        <ClickCatcher
          onPick={(nextLat, nextLng) => onChange({ lat: nextLat, lng: nextLng })}
        />
        <Recenter lat={safeLat} lng={safeLng} />
      </MapContainer>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f8f5ee] px-3.5 py-2.5 text-[11px] text-muted">
        <span>Klik peta atau geser pin untuk menentukan lokasi.</span>
        <span className="font-mono text-[11px] font-medium text-ink">{safeLat.toFixed(6)}, {safeLng.toFixed(6)}</span>
      </div>
    </div>
  );
}
