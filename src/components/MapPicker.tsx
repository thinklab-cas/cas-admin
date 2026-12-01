import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';

const icon = L.divIcon({ className: '', html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#1B5BA8;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.5);transform:rotate(-45deg)"></div>', iconSize: [22, 22], iconAnchor: [11, 22] });
const ghostIcon = L.divIcon({ className: '', html: '<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#FFF3C4;border:4px dashed #D46B08;box-shadow:0 2px 8px rgba(0,0,0,.5);transform:rotate(-45deg)"></div>', iconSize: [28, 28], iconAnchor: [14, 28] });
const TILE = (import.meta.env.VITE_MAP_TILE_URL as string | undefined) ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/** Bản đồ trong hộp thoại (animation mở) cần tính lại kích thước, nếu không chỉ vẽ được một phần ô bản đồ. */
function FixSize() {
  const m = useMap();
  useEffect(() => {
    const fix = () => m.invalidateSize();
    const t = [60, 250, 600].map((d) => setTimeout(fix, d));
    const ro = new ResizeObserver(fix); ro.observe(m.getContainer());
    return () => { t.forEach(clearTimeout); ro.disconnect(); };
  }, [m]);
  return null;
}
function Follow({ pos }: { pos: [number, number] | null }) { const m = useMap(); useEffect(() => { if (pos) m.setView(pos, Math.max(m.getZoom(), 16)); }, [pos?.[0], pos?.[1]]); return null; }
/** Chưa có vị trí: hiện một ghim mờ ở giữa khung nhìn để admin kéo tới đúng chỗ (ghim di chuyển theo khi kéo bản đồ). */
function GhostPin({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  const m = useMap();
  const [c, setC] = useState(m.getCenter());
  useMapEvents({ moveend: () => setC(m.getCenter()) });
  return <Marker position={c} icon={ghostIcon} draggable eventHandlers={{ dragend: (e) => { const p = (e.target as L.Marker).getLatLng(); onPick(p.lat, p.lng); } }}><Tooltip permanent direction="top" offset={[0, -26]}>Kéo ghim này tới đúng vị trí</Tooltip></Marker>;
}
function Click({ onPick }: { onPick: (lat: number, lng: number) => void }) { useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) }); return null; }

/** Bản đồ chọn vị trí: bấm để đặt ghim, kéo ghim để chỉnh tay. */
export function MapPicker({ lat, lng, center, onChange }: { lat?: number | null; lng?: number | null; center: [number, number]; onChange: (lat: number, lng: number) => void }) {
  const pos: [number, number] | null = lat != null && lng != null ? [lat, lng] : null;
  return (
    <MapContainer center={pos ?? center} zoom={pos ? 16 : 14} style={{ height: 320, borderRadius: 8 }} scrollWheelZoom>
      <TileLayer url={TILE} attribution='&copy; OpenStreetMap' />
      <FixSize />
      <Follow pos={pos} />
      <Click onPick={onChange} />
      {!pos ? <GhostPin onPick={onChange} /> : null}
      {pos ? <Marker position={pos} icon={icon} draggable eventHandlers={{ dragend: (e) => { const p = (e.target as L.Marker).getLatLng(); onChange(p.lat, p.lng); } }} /> : null}
    </MapContainer>
  );
}
