import { CheckCircleFilled, EnvironmentOutlined, EditOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Form, Input, Space, Tag, message, type FormInstance } from 'antd';
import { useRef } from 'react';
import { api, showError } from '../api';
import { CrudPage } from '../components/CrudPage';
import { MapPicker } from '../components/MapPicker';

const statusTag: Record<string, [string, string]> = { OK: ['green', 'Đã định vị tự động'], MANUAL: ['blue', 'Đã chỉnh tay'], FAILED: ['red', 'Chưa tìm thấy vị trí'], PENDING: ['default', 'Chưa định vị'] };
const round = (n: number) => Number(n.toFixed(6));

/** Dò địa chỉ → đặt ghim đề xuất lên bản đồ (CHƯA ghi nhận cho tới khi admin bấm “Xác nhận vị trí”). */
async function locate(form: FormInstance, address: string | undefined) {
  form.setFields([{ name: 'location', errors: [] }]);
  if (!address || address.trim().length < 3) { message.warning('Vui lòng nhập địa chỉ trước'); return; }
  try {
    const r = await api<any>('/admin/geocode', { method: 'POST', body: { query: address } });
    if (r.found) {
      form.setFieldsValue({ lat: round(r.lat), lng: round(r.lng), geocodeStatus: 'OK', locationConfirmed: false, locationLabel: r.displayName });
      message.info('Đã định vị địa chỉ trên bản đồ. Hãy kiểm tra ghim rồi bấm “Xác nhận vị trí”.');
    } else {
      form.setFieldsValue({ lat: null, lng: null, geocodeStatus: 'FAILED', locationConfirmed: false, locationLabel: '' });
      message.warning(r.message);
    }
  } catch (e) { showError(e); }
}

/** Ô địa chỉ: nhập xong (Enter hoặc rời ô) thì tự dò vị trí lên bản đồ. Sửa địa chỉ → phải xác nhận lại. */
function AddressInput({ form, id, value, onChange }: { form: FormInstance; id?: string; value?: string; onChange?: (v: string) => void }) {
  const searched = useRef(value ?? '');
  const run = async () => {
    const v = (value ?? '').trim();
    if (v.length < 3 || v === searched.current) return;
    searched.current = v;
    await locate(form, v);
  };
  return (
    <Input id={id} value={value} placeholder="Ví dụ: 10 Lương Thế Vinh, Hạc Thành, Thanh Hóa" maxLength={300} allowClear
      onChange={(e) => { onChange?.(e.target.value); form.setFieldsValue({ locationConfirmed: false }); }}
      onPressEnter={(e) => { e.preventDefault(); void run(); }} onBlur={() => void run()} />
  );
}

function LocationBlock({ form, center }: { form: FormInstance; center: [number, number] }) {
  // Đọc trực tiếp từ form; component được bọc trong <Form.Item shouldUpdate> nên tự vẽ lại khi lat/lng/xác nhận đổi.
  const lat = form.getFieldValue('lat');
  const lng = form.getFieldValue('lng');
  const confirmed = !!form.getFieldValue('locationConfirmed');
  const st = form.getFieldValue('geocodeStatus');
  const label = form.getFieldValue('locationLabel');
  const has = lat != null && lng != null;
  return (
    <div>
      <Space style={{ marginBottom: 8 }} wrap>
        <Button icon={<EnvironmentOutlined />} onClick={async () => { await locate(form, form.getFieldValue('address')); }}>Tìm lại vị trí từ địa chỉ</Button>
        {has && !confirmed ? <Button type="primary" icon={<CheckCircleFilled />} onClick={() => { form.setFieldsValue({ locationConfirmed: true }); form.validateFields(['location']).catch(() => {}); }}>Xác nhận vị trí này</Button> : null}
        {has && confirmed ? <Button icon={<EditOutlined />} onClick={() => { form.setFieldsValue({ locationConfirmed: false }); }}>Chỉnh lại vị trí</Button> : null}
        {st ? <Tag color={statusTag[st]?.[0]}>{statusTag[st]?.[1]}</Tag> : null}
      </Space>
      <MapPicker lat={lat} lng={lng} center={center}
        onChange={(a, b) => { form.setFields([{ name: 'location', errors: [] }]); form.setFieldsValue({ lat: round(a), lng: round(b), geocodeStatus: 'MANUAL', locationConfirmed: false }); }} />
      {!has ? <Alert style={{ marginTop: 8 }} type="info" showIcon message="Chưa có vị trí — nhập địa chỉ ở trên, hệ thống sẽ tự định vị lên bản đồ để anh/chị kiểm tra và xác nhận." />
        : confirmed ? <Alert style={{ marginTop: 8 }} type="success" showIcon message={`Đã xác nhận vị trí (${lat}, ${lng}). Bấm “Lưu” để ghi nhận.`} />
        : <Alert style={{ marginTop: 8 }} type="warning" showIcon message="Vị trí CHƯA được xác nhận"
            description={<>{label ? <div>Hệ thống tìm thấy: {label}</div> : null}Kiểm tra ghim trên bản đồ (bấm vào bản đồ hoặc kéo ghim nếu chưa đúng), rồi bấm “Xác nhận vị trí này”. Chưa xác nhận thì chưa lưu được. Vẫn có thể sửa các thông tin khác của cán bộ.</>} />}
    </div>
  );
}

export function Officers() {
  const s = useQuery({ queryKey: ['settings'], queryFn: () => api<any>('/admin/settings') });
  const center: [number, number] = [s.data?.mapCenterLat ?? 21.0285, s.data?.mapCenterLng ?? 105.8542];
  return (
    <CrudPage
      resource="officers" title="Cảnh sát khu vực" modalWidth={820}
      hint="Quy trình: nhập thông tin và địa chỉ → hệ thống tự định vị trên bản đồ → kiểm tra/chỉnh ghim → bấm “Xác nhận vị trí này” → bấm “Lưu”. Chỉ khi xác nhận vị trí mới được ghi nhận. Số điện thoại là số người dân sẽ gọi."
      afterLoad={(r) => ({ ...r, hamletIds: (r.hamlets ?? []).map((h: any) => h.id), locationConfirmed: r.lat != null && r.lng != null, locationLabel: '' })}
      beforeSubmit={(v) => ({ ...v, hamlets: undefined, locationLabel: undefined })}
      fields={[
        { name: 'fullName', label: 'Họ và tên', required: true },
        { name: 'rank', label: 'Cấp bậc', placeholder: 'Ví dụ: Thiếu tá', width: 100 },
        { name: 'position', label: 'Chức vụ', inTable: false },
        { name: 'phone', label: 'Số điện thoại', required: true, width: 130 },
        { name: 'avatarUrl', label: 'Ảnh đại diện', type: 'image', inTable: false },
        { name: 'hamletIds', label: 'Tổ dân cư phụ trách', type: 'select', multiple: true, inTable: false, optionsFrom: { resource: 'hamlets' } },
        { name: 'areaNote', label: 'Địa bàn phụ trách (mô tả)', inTable: false },
        { name: 'address', label: 'Địa chỉ làm việc / địa chỉ để định vị', inTable: false, type: 'custom', required: true,
          help: 'Nhập xong bấm Enter hoặc rời khỏi ô: hệ thống tự tìm vị trí trên bản đồ bên dưới.',
          custom: (form) => <AddressInput form={form} /> },
        { name: 'location', label: 'Vị trí trên bản đồ (phải xác nhận mới lưu được)', type: 'custom', inTable: false,
          rules: (form) => [{ validator: async () => {
            const has = form.getFieldValue('lat') != null && form.getFieldValue('lng') != null;
            if (!has) throw new Error('Chưa có vị trí trên bản đồ — hãy nhập địa chỉ để hệ thống định vị');
            if (!form.getFieldValue('locationConfirmed')) throw new Error('Hãy kiểm tra ghim rồi bấm “Xác nhận vị trí này” trước khi lưu');
          } }],
          custom: (form) => <Form.Item noStyle shouldUpdate>{() => <LocationBlock form={form} center={center} />}</Form.Item> },
        { name: 'enabled', label: 'Hiển thị trong ứng dụng', type: 'switch' },
        { name: 'isMock', label: 'Loại dữ liệu', type: 'custom', tableOnly: true, tableRender: (v) => (v ? <Tag color="gold">Dữ liệu mẫu</Tag> : <Tag color="green">Thật</Tag>) },
      ]}
    />
  );
}
