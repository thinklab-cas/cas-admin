import { UploadOutlined } from '@ant-design/icons';
import { Alert, Button, Tabs, Tag, Upload, message } from 'antd';
import dayjs from 'dayjs';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, showError } from '../api';
import { CrudPage, type Field } from '../components/CrudPage';
import { useCan } from '../hooks';

const sort: Field = { name: 'sortOrder', label: 'Thứ tự', type: 'number', width: 80, help: 'Số nhỏ hiển thị trước' };
const enabled: Field = { name: 'enabled', label: 'Hiển thị', type: 'switch', width: 90 };
const placeholderCol = { title: 'Nội dung', dataIndex: 'isPlaceholder', width: 120, render: (v: boolean) => (v ? <Tag color="gold">Giữ chỗ</Tag> : <Tag color="green">Đã cập nhật</Tag>) };
const COLORS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((c) => ({ value: c, label: c }));

// ---------- Tổ dân phố ----------
export const Hamlets = () => {
  const can = useCan();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const toolbar = can('hamlets', 'create') ? (
    <Upload accept=".xlsx" showUploadList={false} disabled={busy} customRequest={async ({ file, onSuccess }) => {
      setBusy(true);
      try { const f = new FormData(); f.append('file', file as File); const r = await api<any>('/admin/hamlets-import', { method: 'POST', form: f }); message.success(`Nhập xong: ${r.created} tổ mới, ${r.updated} cập nhật, ${r.skipped} dòng bỏ qua`); qc.invalidateQueries({ queryKey: ['crud', 'hamlets'] }); onSuccess?.(r); } catch (e) { showError(e); } finally { setBusy(false); }
    }}><Button icon={<UploadOutlined />} loading={busy}>Nhập từ Excel</Button></Upload>
  ) : null;
  return (
    <CrudPage resource="hamlets" title="Tổ dân phố" toolbar={toolbar} modalWidth={640}
      hint="Danh sách này hiện ở màn “Chọn tổ dân phố” của người dân. Nhập Excel: cột Tên tổ | Khu vực | Tổ trưởng | SĐT | Số hộ (hàng 1 là tiêu đề; trùng tên thì cập nhật). Gán số nhà từng hộ: chưa hỗ trợ."
      fields={[
        { name: 'name', label: 'Tên tổ dân phố', required: true }, { name: 'area', label: 'Khu vực (phường/xã cũ)', width: 140, placeholder: 'Ví dụ: Đông Hương' },
        { name: 'leaderName', label: 'Tổ trưởng', tableRender: (v) => v || <span className="hint" style={{ margin: 0 }}>[Họ tên]</span> }, { name: 'leaderPhone', label: 'SĐT tổ trưởng', width: 130, tableRender: (v) => v || <span className="hint" style={{ margin: 0 }}>[SĐT]</span> },
        { name: 'householdCount', label: 'Số hộ', type: 'number', width: 80 },
        { name: 'officers', label: 'CSKV phụ trách', type: 'custom', tableOnly: true, tableRender: (_v, r) => (r.officers?.length ? r.officers.map((o: any) => o.fullName).join(', ') : <span className="hint" style={{ margin: 0 }}>[Gán ở mục Cảnh sát khu vực]</span>) },
        { name: 'users', label: 'Người dùng MiniApp', type: 'custom', tableOnly: true, tableRender: (_v, r) => r._count?.citizens ?? 0 },
        sort, enabled]} extraColumns={[placeholderCol]} />
  );
};

export const About = () => (
  <CrudPage resource="directory" title="Giới thiệu phường — bộ máy" hint="Hiển thị ở mục “Giới thiệu phường” trên Mini App. Số liệu (dân số, diện tích…) và giới thiệu chung sửa tại Cài đặt → Cấu hình đơn vị."
    fields={[{ name: 'title', label: 'Đơn vị / chức danh', required: true }, { name: 'holderName', label: 'Họ tên', inTable: false }, { name: 'phone', label: 'Số điện thoại', width: 140 }, { name: 'description', label: 'Mô tả', type: 'textarea' }, sort, enabled]} extraColumns={[placeholderCol]} />
);
export const Hotlines = () => (
  <CrudPage resource="hotlines" title="Đường dây nóng" hint="Số điện thoại trực ban và khẩn cấp. Người dân bấm để gọi."
    fields={[{ name: 'name', label: 'Tên', required: true }, { name: 'phone', label: 'Số điện thoại', required: true, width: 150 }, { name: 'note', label: 'Ghi chú', placeholder: 'Khẩn cấp, Trực ban 24/7…' }, { name: 'icon', label: 'Biểu tượng', inTable: false, help: 'siren, landmark, car, flame, medical, phone' }, { name: 'color', label: 'Màu', type: 'select', inTable: false, options: COLORS }, sort, enabled]} extraColumns={[placeholderCol]} />
);
export const Legal = () => (
  <CrudPage resource="legal-docs" title="Phổ biến pháp luật" hint="Văn bản, hướng dẫn, cảnh báo. Thêm đường dẫn để người dân mở bài chi tiết."
    fields={[{ name: 'title', label: 'Tiêu đề', required: true }, { name: 'summary', label: 'Mô tả ngắn' }, { name: 'url', label: 'Đường dẫn bài/văn bản', inTable: false }, { name: 'icon', label: 'Biểu tượng', inTable: false, help: 'file, shield, lock, hardhat' }, { name: 'color', label: 'Màu', type: 'select', inTable: false, options: COLORS }, sort, enabled]} />
);
export const Culture = () => (
  <CrudPage resource="culture-sites" title="Văn hóa – Du lịch" modalWidth={700} hint="Di tích, công viên, lễ hội, sự kiện hiển thị trong mục Văn hóa – Du lịch."
    fields={[{ name: 'name', label: 'Tên', required: true }, { name: 'type', label: 'Loại', type: 'select', required: true, width: 120, options: ['Di tích', 'Công viên', 'Sự kiện', 'Điểm tham quan', 'Khác'].map((x) => ({ value: x, label: x })) },
      { name: 'hamletId', label: 'Tổ dân phố', type: 'select', optionsFrom: { resource: 'hamlets' }, tableRender: (_v, r) => r.hamlet?.name ?? 'Toàn phường' }, { name: 'address', label: 'Địa chỉ', inTable: false }, { name: 'description', label: 'Mô tả', type: 'textarea', inTable: false }, { name: 'imageUrl', label: 'Ảnh', type: 'image', inTable: false }, sort, enabled]} extraColumns={[placeholderCol]} />
);

// ---------- Tin tức ----------
const newsStatus = [{ value: 'DRAFT', label: 'Bản nháp' }, { value: 'PUBLISHED', label: 'Xuất bản' }];
export const News = () => {
  const can = useCan();
  return (
    <Tabs items={[
      { key: 'n', label: 'Bài viết', children: <CrudPage resource="news" title="Bài viết" fetchOnEdit modalWidth={900}
        hint="Bài ở trạng thái “Bản nháp” hoặc có giờ xuất bản trong tương lai sẽ chưa hiện cho người dân. Xuất bản cần quyền Duyệt. Tin ghim hiển thị lên đầu."
        defaults={{ status: 'DRAFT' }}
        fields={[
          { name: 'title', label: 'Tiêu đề', required: true },
          { name: 'categoryId', label: 'Chuyên mục', type: 'select', required: true, optionsFrom: { resource: 'news-categories' }, tableRender: (_v, r) => r.category?.name },
          { name: 'status', label: 'Trạng thái', type: 'select', required: true, options: newsStatus.filter((s) => s.value === 'DRAFT' || can('news', 'approve')), width: 110, tableRender: (v) => <Tag color={v === 'PUBLISHED' ? 'green' : 'default'}>{v === 'PUBLISHED' ? 'Đã đăng' : 'Bản nháp'}</Tag> },
          { name: 'viewCount', label: 'Lượt xem', type: 'custom', tableOnly: true, width: 90, tableRender: (v) => (v ?? 0).toLocaleString('vi') },
          { name: 'isPinned', label: 'Ghim tin nổi bật', type: 'switch', width: 100 },
          { name: 'publishAt', label: 'Ngày đăng / giờ xuất bản', type: 'datetime', help: 'Để trống = xuất bản ngay khi chọn “Xuất bản”', tableRender: (v) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—') },
          { name: 'coverUrl', label: 'Ảnh đại diện', type: 'image', inTable: false },
          { name: 'summary', label: 'Tóm tắt (tối đa 500 ký tự)', type: 'textarea', inTable: false },
          { name: 'contentHtml', label: 'Nội dung', type: 'rich', inTable: false },
          { name: 'isMock', label: 'Loại', type: 'custom', tableOnly: true, tableRender: (v) => (v ? <Tag color="gold">Tin mẫu</Tag> : <Tag color="green">Thật</Tag>) },
        ]} /> },
      { key: 'c', label: 'Chuyên mục', children: <CrudPage resource="news-categories" title="Chuyên mục tin" fields={[{ name: 'name', label: 'Tên chuyên mục', required: true }, sort, enabled]} /> },
    ]} />
  );
};

// ---------- Cài đặt: lĩnh vực phản ánh, đơn vị chủ trì, ô chức năng ----------
export const FeedbackCategories = () => (
  <CrudPage resource="feedback-categories" title="Lĩnh vực phản ánh" hint="Lĩnh vực người dân chọn khi gửi phản ánh. “Thời hạn” là số ngày xử lý (SLA); lĩnh vực ANTT chuyển Công an xử lý, UBND chỉ theo dõi."
    fields={[{ name: 'name', label: 'Tên lĩnh vực', required: true }, { name: 'color', label: 'Màu hiển thị', required: true, width: 110, help: 'Dạng #RRGGBB', tableRender: (v) => <span className="pill" style={{ background: `${v}1a`, color: v }}>{v}</span> },
      { name: 'slaDays', label: 'Thời hạn xử lý (ngày)', type: 'number', width: 140 }, { name: 'isPolice', label: 'Chuyển Công an xử lý', type: 'switch', width: 150 }, sort, enabled]} defaults={{ color: '#8a8f98', slaDays: 5 }} />
);
export const Departments = () => (
  <CrudPage resource="departments" title="Đơn vị / cán bộ chủ trì" hint="Danh sách gợi ý khi phân công chủ trì/phối hợp xử lý phản ánh và giao nhiệm vụ."
    fields={[{ name: 'name', label: 'Tên đơn vị / chức danh', required: true }, sort, enabled]} />
);
export const MenuItems = () => (
  <CrudPage resource="menu-items" title="Ô chức năng trang chủ Mini App" canCreate={false} canDelete={false} searchable={false}
    hint="Bật/tắt, đổi tên, đổi nhóm và sắp xếp các ô ở trang chủ. Ô chỉ hiển thị khi tính năng tương ứng đang BẬT ở “Quản lý tính năng”."
    fields={[{ name: 'label', label: 'Tên hiển thị', required: true }, { name: 'description', label: 'Mô tả ngắn' },
      { name: 'section', label: 'Nhóm', type: 'select', width: 160, options: [{ value: 'services', label: 'Dịch vụ chính' }, { value: 'security', label: 'An ninh trật tự' }, { value: 'explore', label: 'Khám phá' }, { value: 'hidden', label: 'Không hiện trên trang chủ' }] },
      { name: 'icon', label: 'Biểu tượng', required: true, inTable: false }, { name: 'color', label: 'Màu', type: 'select', inTable: false, options: COLORS }, sort, enabled]} />
);

// ---------- Tính năng cũ (ẩn mặc định, bật lại được) ----------
export const Faq = () => (
  <div>
    <Alert type="info" showIcon style={{ marginBottom: 12 }} message="Tính năng của bản Công an số cũ, không nằm trong phạm vi Hạc Thành Số. Đang được bật lại bởi Quản trị kỹ thuật." />
    <Tabs items={[
      { key: 'faq', label: 'Câu hỏi & trả lời', children: <CrudPage resource="faqs" title="Câu hỏi & trả lời" fetchOnEdit modalWidth={800}
        fields={[{ name: 'categoryId', label: 'Lĩnh vực', type: 'select', required: true, optionsFrom: { resource: 'faq-categories' }, tableRender: (_v, r) => r.category?.name }, { name: 'question', label: 'Câu hỏi', required: true }, { name: 'answerHtml', label: 'Câu trả lời', type: 'rich', required: true }, sort, enabled]} extraColumns={[placeholderCol]} /> },
      { key: 'cat', label: 'Lĩnh vực', children: <CrudPage resource="faq-categories" title="Lĩnh vực" fields={[{ name: 'name', label: 'Tên lĩnh vực', required: true }, { name: 'icon', label: 'Biểu tượng', help: 'Ví dụ: home, id-card, siren, flame, car, clock' }, sort, enabled]} /> },
    ]} />
  </div>
);
export const Timeline = () => (
  <CrudPage resource="timeline" title="Lịch sử hình thành" hint="Mỗi mục là một mốc thời gian kèm nội dung."
    fields={[{ name: 'label', label: 'Mốc thời gian / tiêu đề', required: true, placeholder: 'Ví dụ: 01/07/2025' }, { name: 'contentHtml', label: 'Nội dung', type: 'rich', required: true }, sort, enabled]} extraColumns={[placeholderCol]} />
);
export const Banners = () => (
  <CrudPage resource="banners" title="Banner trang chủ (cũ)" hint="Ảnh trượt của giao diện cũ. Nên dùng ảnh ngang tỷ lệ 16:9."
    fields={[{ name: 'title', label: 'Tiêu đề (mô tả ảnh)' }, { name: 'imageUrl', label: 'Ảnh', type: 'image', required: true }, { name: 'linkUrl', label: 'Liên kết khi bấm', inTable: false }, sort, enabled]} extraColumns={[placeholderCol]} />
);
export const Utilities = () => (
  <CrudPage resource="utilities" title="Tiện ích (cũ)" hint="Khối tiện ích “đang phát triển” của giao diện cũ."
    fields={[{ name: 'label', label: 'Tên tiện ích', required: true }, { name: 'icon', label: 'Biểu tượng', required: true }, sort, enabled]} />
);
