import { useQuery } from '@tanstack/react-query';
import { FEEDBACK_STATUS_LABEL, type FeedbackStatus } from '@cas/shared';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Skeleton } from 'antd';
import { useNavigate } from 'react-router-dom';
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet';
import { api } from '../api';
import { Box } from '../components/charts';

const TILE = (import.meta.env.VITE_MAP_TILE_URL as string | undefined) ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
void L;
export function MapPage() {
  const nav = useNavigate();
  const q = useQuery({ queryKey: ['map'], queryFn: () => api<any>('/admin/reports/map') });
  if (q.isLoading || !q.data) return <Skeleton active />;
  const { center, fields, points } = q.data;
  return (
    <div className="g21">
      <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--line)' }}>
        <MapContainer center={[center.lat, center.lng]} zoom={center.zoom} style={{ height: 520 }} scrollWheelZoom>
          <TileLayer url={TILE} attribution="&copy; OpenStreetMap" />
          {points.map((p: any) => (
            <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={p.open ? 9 : 6} pathOptions={{ color: '#fff', weight: 2, fillColor: p.color, fillOpacity: p.open ? 0.95 : 0.5 }} eventHandlers={{ click: () => nav(`/feedback?open=${p.id}`) }}>
              <Tooltip>{p.code} · {p.title}<br />{FEEDBACK_STATUS_LABEL[p.status as FeedbackStatus]}{p.hamlet ? ` · ${p.hamlet}` : ''}</Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
      <Box title="Chú giải" sub="Bấm điểm để mở phản ánh">
        {fields.map((f: any) => <div key={f.id} style={{ padding: '5px 0' }}><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: f.color, marginRight: 8 }} />{f.name}</div>)}
        <p className="hint" style={{ marginTop: 10 }}>{points.length} phản ánh có tọa độ (điểm mờ = đã xử lý xong). Ranh giới tổ dân phố sẽ vẽ khi có dữ liệu GIS chính thức.</p>
      </Box>
    </div>
  );
}
