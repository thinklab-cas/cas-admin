import { EnvironmentOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Form, Space, Tag, message } from 'antd';
import { api, showError } from '../api';
import { CrudPage } from '../components/CrudPage';
import { MapPicker } from '../components/MapPicker';

const statusTag: Record<string, [string, string]> = { OK: ['green', 'Đã định vị tự động'], MANUAL: ['blue', 'Đã chỉnh tay'], FAILED: ['red', 'Chưa tìm thấy vị trí'], PENDING: ['default', 'Chưa định vị'] };

export function Officers() {
  const s = useQuery({ queryKey: ['settings'], queryFn: () => api<any>('/admin/settings') });
  const center: [number, number] = [s.data?.mapCenterLat ?? 21.0285, s.data?.mapCenterLng ?? 105.8542];
  return (
    <CrudPage
      resource="officers" title="Cảnh sát khu vực" modalWidth={820}
      hint="Nhập địa chỉ rồi bấm “Tìm vị trí trên bản đồ”. Nếu ghim chưa đúng, hãy kéo ghim hoặc bấm vào vị trí đúng trên bản đồ. Số điện thoại là số người dân sẽ gọi."
      afterLoad={(r) => ({ ...r, hamletIds: (r.hamlets ?? []).map((h: any) => h.id) })}
      beforeSubmit={(v) => ({ ...v, hamlets: undefined })}
      fields={[
        { name: 'fullName', label: 'Họ và tên', required: true },
        { name: 'rank', label: 'Cấp bậc', placeholder: 'Ví dụ: Thiếu tá', width: 100 },
        { name: 'position', label: 'Chức vụ', inTable: false },
        { name: 'phone', label: 'Số điện thoại', required: true, width: 130 },
        { name: 'avatarUrl', label: 'Ảnh đại diện', type: 'image', inTable: false },
        { name: 'hamletIds', label: 'Tổ dân cư phụ trách', type: 'select', multiple: true, inTable: false, optionsFrom: { resource: 'hamlets' } },
        { name: 'areaNote', label: 'Địa bàn phụ trách (mô tả)', inTable: false },
        { name: 'address', label: 'Địa chỉ làm việc / địa chỉ để định vị', inTable: false },
        { name: 'location', label: 'Vị trí trên bản đồ', type: 'custom', inTable: false, custom: (form) => (
          <div>
            <Space style={{ marginBottom: 8 }} wrap>
              <Button icon={<EnvironmentOutlined />} onClick={async () => {
                const address = form.getFieldValue('address');
                if (!address || address.length < 3) { message.warning('Vui lòng nhập địa chỉ trước'); return; }
                try {
                  const r = await api<any>('/admin/geocode', { method: 'POST', body: { query: address } });
                  if (r.found) { form.setFieldsValue({ lat: Number(r.lat.toFixed(6)), lng: Number(r.lng.toFixed(6)) }); message.success('Đã tìm thấy vị trí. Hãy kéo ghim nếu cần chỉnh.'); }
                  else message.warning(r.message);
                } catch (e) { showError(e); }
              }}>Tìm vị trí trên bản đồ</Button>
              <Form.Item noStyle shouldUpdate>{() => { const st = form.getFieldValue('geocodeStatus'); return st ? <Tag color={statusTag[st]?.[0]}>{statusTag[st]?.[1]}</Tag> : null; }}</Form.Item>
            </Space>
            <Form.Item noStyle shouldUpdate>{() => <MapPicker lat={form.getFieldValue('lat')} lng={form.getFieldValue('lng')} center={center} onChange={(a, b) => form.setFieldsValue({ lat: Number(a.toFixed(6)), lng: Number(b.toFixed(6)) })} />}</Form.Item>
            <Form.Item noStyle shouldUpdate>{() => { const lat = form.getFieldValue('lat'); return lat == null ? <Alert style={{ marginTop: 8 }} type="info" showIcon message="Chưa có vị trí — cán bộ sẽ chưa hiện trên bản đồ của người dân." /> : <p className="hint">Tọa độ: {lat}, {form.getFieldValue('lng')}</p>; }}</Form.Item>
          </div>) },
        { name: 'enabled', label: 'Hiển thị trong ứng dụng', type: 'switch' },
        { name: 'isMock', label: 'Loại dữ liệu', type: 'custom', tableOnly: true, tableRender: (v) => (v ? <Tag color="gold">Dữ liệu mẫu</Tag> : <Tag color="green">Thật</Tag>) },
      ]}
    />
  );
}
