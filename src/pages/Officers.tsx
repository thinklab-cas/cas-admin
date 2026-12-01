import { CheckCircleFilled, EnvironmentOutlined, EditOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, AutoComplete, Button, Form, Input, Space, Tag, message, type FormInstance } from 'antd';
import { useRef, useState } from 'react';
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
      form.setFieldsValue({ locationNotFound: false, lat: round(r.lat), lng: round(r.lng), geocodeStatus: 'OK', locationConfirmed: false, locationLabel: r.displayName + (r.precision && PRECISION_NOTE[r.precision] ? ` — ${PRECISION_NOTE[r.precision]}` : '') });
      message.info('Đã định vị địa chỉ trên bản đồ. Hãy kiểm tra ghim rồi bấm “Xác nhận vị trí”.');
    } else {
      // Không tìm thấy: KHÔNG chặn — admin tự bấm lên bản đồ để đặt ghim. Ghim cũ (nếu có) giữ nguyên nhưng phải xác nhận lại.
      form.setFieldsValue({ geocodeStatus: form.getFieldValue('lat') != null ? 'MANUAL' : 'FAILED', locationConfirmed: false, locationLabel: '', locationNotFound: true });
      message.warning('Không tìm thấy địa chỉ này. Anh/chị hãy bấm trực tiếp lên bản đồ để đặt ghim đúng vị trí.');
    }
  } catch (e) { showError(e); }
}

interface Suggestion { lat: number; lng: number; displayName: string; precision?: 'house' | 'street' | 'area' }
const PRECISION_NOTE: Record<string, string> = { street: 'chỉ tới tên đường — hãy kéo ghim đến đúng số nhà', area: 'chỉ tới khu vực — hãy kéo ghim đến đúng chỗ' };
/** Số nhà admin đã gõ ở đầu địa chỉ (vd. "số 10 ...", "25/3 ..."). */
const houseNo = (q: string) => /^\s*(?:số\s+)?(\d+[a-zA-Z]?(?:\/\d+[a-zA-Z]?)*)\s*[,\s]/i.exec(q)?.[1];

/**
 * Ô địa chỉ có gợi ý khi gõ (như Google Maps): gõ ≥3 ký tự → danh sách gợi ý → chọn thì ghim hiện lên bản đồ.
 * Enter/rời ô mà chưa chọn gợi ý → dò địa chỉ như đã gõ. Mọi thay đổi đều phải xác nhận lại vị trí.
 */
function AddressInput({ form, center, id, value, onChange }: { form: FormInstance; center: [number, number]; id?: string; value?: string; onChange?: (v: string) => void }) {
  const searched = useRef(value ?? '');
  const [opts, setOpts] = useState<Suggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const seq = useRef(0);

  const fetchSuggest = (q: string) => {
    clearTimeout(timer.current);
    if (q.trim().length < 3) { setOpts([]); return; }
    timer.current = setTimeout(async () => {
      const mine = ++seq.current;
      setBusy(true);
      try {
        const r = await api<{ items: Suggestion[] }>(`/admin/geocode/suggest?q=${encodeURIComponent(q)}&lat=${center[0]}&lng=${center[1]}`);
        if (mine === seq.current) setOpts(r.items);
      } catch { if (mine === seq.current) setOpts([]); } finally { if (mine === seq.current) setBusy(false); }
    }, 350);
  };
  const pick = (s: Suggestion) => {
    const typed = value ?? '';
    const n = houseNo(typed);
    // Gợi ý chỉ tới tên đường mà admin đã gõ số nhà → giữ số nhà trong địa chỉ lưu.
    const label = n && s.precision !== 'house' && !s.displayName.startsWith(n) ? `Số ${n}, ${s.displayName}` : s.displayName;
    searched.current = label;
    onChange?.(label);
    form.setFields([{ name: 'location', errors: [] }]);
    form.setFieldsValue({ address: label, locationNotFound: false, lat: round(s.lat), lng: round(s.lng), geocodeStatus: 'OK', locationConfirmed: false, locationLabel: s.displayName + (s.precision && PRECISION_NOTE[s.precision] ? ` — ${PRECISION_NOTE[s.precision]}` : '') });
    setOpts([]);
  };
  const run = async () => {
    const v = (value ?? '').trim();
    if (v.length < 3 || v === searched.current) return;
    searched.current = v;
    await locate(form, v);
  };
  return (
    <AutoComplete id={id} value={value} style={{ width: '100%' }} allowClear defaultActiveFirstOption={false} notFoundContent={busy ? 'Đang tìm…' : (value ?? '').trim().length >= 3 ? <span style={{ color: '#8c8c8c' }}>Không có gợi ý. Bấm Enter để dò lại, hoặc bấm thẳng lên bản đồ để tự chọn vị trí.</span> : null}
      options={opts.map((o, i) => ({ value: `sug#${i}`, label: <div><EnvironmentOutlined /> {o.displayName}{o.precision && o.precision !== 'house' ? <span style={{ color: '#8c8c8c' }}> · {o.precision === 'street' ? 'đường' : 'khu vực'}</span> : null}</div> }))}
      onSelect={(k: string) => { const s = opts[Number(k.replace('sug#', ''))]; if (s) pick(s); }}
      onChange={(v: string) => { if (String(v).startsWith('sug#')) return; onChange?.(v); form.setFieldsValue({ locationConfirmed: false }); fetchSuggest(v); }}
      onInputKeyDown={(e) => { if (e.key === 'Enter' && opts.length === 0) { e.preventDefault(); void run(); } }}
      onBlur={() => void run()}>
      <Input placeholder="Gõ để tìm, ví dụ: 10 Lương Thế Vinh, Hạc Thành, Thanh Hóa" />
    </AutoComplete>
  );
}

function LocationBlock({ form, center }: { form: FormInstance; center: [number, number] }) {
  // Đọc trực tiếp từ form; component được bọc trong <Form.Item shouldUpdate> nên tự vẽ lại khi lat/lng/xác nhận đổi.
  const lat = form.getFieldValue('lat');
  const lng = form.getFieldValue('lng');
  const confirmed = !!form.getFieldValue('locationConfirmed');
  const st = form.getFieldValue('geocodeStatus');
  const label = form.getFieldValue('locationLabel');
  const notFound = !!form.getFieldValue('locationNotFound');
  const has = lat != null && lng != null;
  return (
    <div>
      <Space style={{ marginBottom: 8 }} wrap>
        <Button icon={<EnvironmentOutlined />} onClick={async () => { await locate(form, form.getFieldValue('address')); }}>Tìm lại vị trí từ địa chỉ</Button>
        {has && !confirmed ? <Button type="primary" icon={<CheckCircleFilled />} onClick={() => { form.setFieldsValue({ locationConfirmed: true }); form.validateFields(['location']).catch(() => {}); }}>Xác nhận vị trí này</Button> : null}
        {has && confirmed ? <Button icon={<EditOutlined />} onClick={() => { form.setFieldsValue({ locationConfirmed: false }); }}>Chỉnh lại vị trí</Button> : null}
        {st ? <Tag color={statusTag[st]?.[0]}>{statusTag[st]?.[1]}</Tag> : null}
      </Space>
      <Alert style={{ marginBottom: 8 }} type="info" showIcon
        message="Tìm không ra địa chỉ trong ô nhập?"
        description={<>Anh/chị có thể <b>tự đánh dấu vị trí bằng tay</b>: phóng to và kéo bản đồ tới đúng khu vực, rồi <b>kéo biểu tượng ghim</b> (hoặc <b>bấm</b> vào bản đồ) đến đúng chỗ. Sau đó bấm “Xác nhận vị trí này”.</>} />
      <MapPicker lat={lat} lng={lng} center={center}
        onChange={(a, b) => { form.setFields([{ name: 'location', errors: [] }]); form.setFieldsValue({ lat: round(a), lng: round(b), geocodeStatus: 'MANUAL', locationConfirmed: false, locationNotFound: false }); }} />
      {notFound && !confirmed ? <Alert style={{ marginTop: 8 }} type="warning" showIcon message="Không tìm thấy địa chỉ này — hãy tự chọn vị trí trên bản đồ"
          description={<>Phóng to và kéo bản đồ tới đúng khu vực, <b>bấm vào đúng vị trí</b> để đặt ghim (kéo ghim để chỉnh), rồi bấm “Xác nhận vị trí này”. Địa chỉ gõ ở trên vẫn được lưu như đã nhập.{has ? ' Ghim hiện tại là vị trí cũ, chưa xác nhận.' : ''}</>} />
        : !has ? <Alert style={{ marginTop: 8 }} type="info" showIcon message="Chưa có vị trí" description="Gõ địa chỉ và chọn một gợi ý. Nếu không có gợi ý phù hợp, anh/chị có thể bấm trực tiếp lên bản đồ để đặt ghim." />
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
      hint="Quy trình: nhập thông tin và địa chỉ (chọn gợi ý, hoặc tự bấm lên bản đồ nếu không có gợi ý) → kiểm tra/chỉnh ghim → bấm “Xác nhận vị trí này” → bấm “Lưu”. Chỉ khi xác nhận vị trí mới được ghi nhận. Số điện thoại là số người dân sẽ gọi."
      afterLoad={(r) => ({ ...r, hamletIds: (r.hamlets ?? []).map((h: any) => h.id), locationConfirmed: r.lat != null && r.lng != null, locationLabel: '', locationNotFound: false })}
      beforeSubmit={(v) => ({ ...v, hamlets: undefined, locationLabel: undefined, locationNotFound: undefined })}
      fields={[
        { name: 'fullName', label: 'Họ và tên', required: true },
        { name: 'rank', label: 'Cấp bậc', placeholder: 'Ví dụ: Thiếu tá', width: 100 },
        { name: 'position', label: 'Chức vụ', inTable: false },
        { name: 'phone', label: 'Số điện thoại', required: true, width: 130 },
        { name: 'avatarUrl', label: 'Ảnh đại diện', type: 'image', inTable: false },
        { name: 'hamletIds', label: 'Tổ dân cư phụ trách', type: 'select', multiple: true, inTable: false, optionsFrom: { resource: 'hamlets' } },
        { name: 'areaNote', label: 'Địa bàn phụ trách (mô tả)', inTable: false },
        { name: 'address', label: 'Địa chỉ làm việc / địa chỉ để định vị', inTable: false, type: 'custom', required: true,
          help: 'Gõ địa chỉ và chọn một gợi ý (hoặc bấm Enter): ghim sẽ hiện trên bản đồ bên dưới để anh/chị kiểm tra.',
          custom: (form) => <AddressInput form={form} center={center} /> },
        { name: 'location', label: 'Vị trí trên bản đồ (phải xác nhận mới lưu được)', type: 'custom', inTable: false,
          rules: (form) => [{ validator: async () => {
            const has = form.getFieldValue('lat') != null && form.getFieldValue('lng') != null;
            if (!has) throw new Error('Chưa có vị trí trên bản đồ — hãy chọn gợi ý địa chỉ, hoặc bấm lên bản đồ để đặt ghim');
            if (!form.getFieldValue('locationConfirmed')) throw new Error('Hãy kiểm tra ghim rồi bấm “Xác nhận vị trí này” trước khi lưu');
          } }],
          custom: (form) => <Form.Item noStyle shouldUpdate>{() => <LocationBlock form={form} center={center} />}</Form.Item> },
        { name: 'enabled', label: 'Hiển thị trong ứng dụng', type: 'switch' },
        { name: 'isMock', label: 'Loại dữ liệu', type: 'custom', tableOnly: true, tableRender: (v) => (v ? <Tag color="gold">Dữ liệu mẫu</Tag> : <Tag color="green">Thật</Tag>) },
      ]}
    />
  );
}
