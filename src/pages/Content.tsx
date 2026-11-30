import { Tabs, Tag } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { CrudPage, type Field } from '../components/CrudPage';

const sort: Field = { name: 'sortOrder', label: 'Thứ tự', type: 'number', width: 80, help: 'Số nhỏ hiển thị trước' };
const enabled: Field = { name: 'enabled', label: 'Hiển thị', type: 'switch', width: 90 };
const placeholderCol = { title: 'Nội dung', dataIndex: 'isPlaceholder', width: 120, render: (v: boolean) => (v ? <Tag color="gold">Giữ chỗ</Tag> : <Tag color="green">Đã cập nhật</Tag>) };

export const Hamlets = () => (
  <CrudPage resource="hamlets" title="Tổ dân cư" hint="Danh sách này hiện trong hộp chọn “Bạn ở tổ dân cư nào?” của người dân và trong form thông tin cá nhân."
    fields={[{ name: 'name', label: 'Tên tổ dân cư', required: true }, sort, enabled]} extraColumns={[placeholderCol]} />
);
export const Banners = () => (
  <CrudPage resource="banners" title="Banner trang chủ" hint="Ảnh trượt ở đầu trang chủ. Nên dùng ảnh ngang tỷ lệ 16:9."
    fields={[{ name: 'title', label: 'Tiêu đề (mô tả ảnh)' }, { name: 'imageUrl', label: 'Ảnh', type: 'image', required: true }, { name: 'linkUrl', label: 'Liên kết khi bấm (không bắt buộc)', inTable: false }, sort, enabled]} extraColumns={[placeholderCol]} />
);
export const MenuItems = () => (
  <CrudPage resource="menu-items" title="Ô chức năng trang chủ" canCreate={false} canDelete={false} searchable={false}
    hint="Bật/tắt và sắp xếp các ô chức năng ở trang chủ. Đổi tên và mô tả ngắn cho dễ hiểu với người dân."
    fields={[{ name: 'label', label: 'Tên hiển thị', required: true }, { name: 'description', label: 'Mô tả ngắn', help: 'Dòng chữ nhỏ dưới tên, giúp người lớn tuổi hiểu chức năng' }, { name: 'icon', label: 'Biểu tượng', required: true, inTable: false, help: 'Tên biểu tượng (ví dụ shield-check, bot, calendar-days)' }, { name: 'color', label: 'Màu', type: 'select', inTable: false, options: ['blue', 'teal', 'orange', 'indigo', 'green', 'red'].map((c) => ({ value: c, label: c })) }, sort, enabled]} />
);
export const Utilities = () => (
  <CrudPage resource="utilities" title="Tiện ích (đang phát triển)" hint="Các tiện ích hiển thị ở trang chủ kèm nhãn “Đang phát triển”. Bấm vào chỉ báo “Tính năng đang phát triển”."
    fields={[{ name: 'label', label: 'Tên tiện ích', required: true }, { name: 'icon', label: 'Biểu tượng', required: true, help: 'Ví dụ: building-2, flame, video, search, car' }, sort, enabled]} />
);

export const Portal = () => (
  <div>
    <div className="page-head"><h2>Cổng thông tin số</h2></div>
    <Tabs items={[
      { key: 'dir', label: 'Cơ cấu tổ chức', children: <CrudPage resource="directory" title="Cơ cấu tổ chức — số điện thoại trực ban, lãnh đạo" hint="Hiển thị dạng danh sách có nút gọi. Dòng đầu nên là số trực ban 24/24."
        fields={[{ name: 'title', label: 'Chức danh / tên mục', required: true }, { name: 'holderName', label: 'Họ tên người giữ chức danh', inTable: false }, { name: 'phone', label: 'Số điện thoại', width: 140 }, { name: 'description', label: 'Nhiệm vụ phụ trách', type: 'textarea', inTable: false }, sort, enabled]} extraColumns={[placeholderCol]} /> },
      { key: 'his', label: 'Lịch sử hình thành', children: <CrudPage resource="timeline" title="Lịch sử hình thành" hint="Mỗi mục là một mốc thời gian (ví dụ ngày thành lập) kèm nội dung."
        fields={[{ name: 'label', label: 'Mốc thời gian / tiêu đề', required: true, placeholder: 'Ví dụ: 01/07/2025' }, { name: 'contentHtml', label: 'Nội dung', type: 'rich', required: true }, sort, enabled]} extraColumns={[placeholderCol]} /> },
      { key: 'addr', label: 'Địa chỉ', children: <p className="hint">Nội dung tab “Địa chỉ” (địa chỉ, giờ làm việc, Facebook, Zalo OA, giới thiệu) được sửa tại <a href="/settings">Cấu hình đơn vị</a>.</p> },
    ]} />
  </div>
);

export const Reception = () => {
  const [kind, setKind] = useState('LEADER');
  const sites = { optionsFrom: { resource: 'reception-sites' } };
  return (
    <div>
      <div className="page-head"><h2>Lịch tiếp dân</h2></div>
      <Tabs onChange={setKind} items={[
        { key: 'LEADER', label: 'Lãnh đạo tiếp dân', children: <CrudPage key="L" resource="reception-schedules" title="Lịch lãnh đạo tiếp dân" filterKey="kind" filterValue="LEADER" defaults={{ kind: 'LEADER', title: 'Lãnh đạo tiếp dân' }}
          hint="Cập nhật thường xuyên. Lịch đã qua ngày sẽ tự ẩn khỏi ứng dụng của người dân."
          fields={[{ name: 'title', label: 'Tiêu đề', required: true }, { name: 'date', label: 'Ngày tiếp', type: 'date', required: true, tableRender: (v) => (v ? dayjs(v).format('DD/MM/YYYY') : '—') }, { name: 'timeText', label: 'Khung giờ', required: true, placeholder: '08:00 - 10:30', width: 130 }, { name: 'leaderTitle', label: 'Cấp bậc / chức vụ người tiếp', inTable: false }, { name: 'leaderName', label: 'Người tiếp dân' }, { name: 'siteId', label: 'Địa điểm', type: 'select', ...sites, tableRender: (_v, r) => r.site?.name ?? '—' }, { name: 'content', label: 'Nội dung tiếp dân', type: 'textarea', inTable: false }, { name: 'kind', label: '', hidden: () => true, inTable: false }, enabled]} /> },
        { key: 'REGULAR', label: 'Tiếp dân thường xuyên', children: <CrudPage key="R" resource="reception-schedules" title="Lịch tiếp dân thường xuyên" filterKey="kind" filterValue="REGULAR" defaults={{ kind: 'REGULAR', title: 'Tiếp dân thường xuyên' }}
          hint="Ít thay đổi (ví dụ Thứ 2 - Thứ 6, giờ hành chính)."
          fields={[{ name: 'title', label: 'Tiêu đề', required: true }, { name: 'daysText', label: 'Ngày tiếp', required: true, placeholder: 'Thứ 2 - Thứ 6' }, { name: 'timeText', label: 'Khung giờ', required: true, placeholder: '07:00 - 11:30 và 13:30 - 17:00' }, { name: 'siteId', label: 'Địa điểm', type: 'select', ...sites, tableRender: (_v, r) => r.site?.name ?? '—' }, { name: 'content', label: 'Mô tả', type: 'textarea', inTable: false }, { name: 'kind', label: '', hidden: () => true, inTable: false }, enabled]} /> },
        { key: 'SITES', label: 'Địa điểm tiếp dân', children: <CrudPage resource="reception-sites" title="Trụ sở / cụm tiếp dân" hint="Hiển thị ở phần “Địa điểm tiếp dân” kèm nút Chỉ đường."
          fields={[{ name: 'name', label: 'Tên địa điểm', required: true }, { name: 'address', label: 'Địa chỉ', required: true }, { name: 'description', label: 'Mô tả', type: 'textarea', inTable: false }, { name: 'directionsUrl', label: 'Liên kết chỉ đường (để trống = tự tạo từ địa chỉ)', inTable: false }, sort, enabled]} extraColumns={[placeholderCol]} /> },
      ]} />
      <span style={{ display: 'none' }}>{kind}</span>
    </div>
  );
};

export const Assistant = () => (
  <div>
    <div className="page-head"><h2>Trợ lý ảo CAND</h2></div>
    <p className="hint">Không dùng AI: người dân chọn lĩnh vực rồi bấm câu hỏi có sẵn để xem câu trả lời. Phân loại theo lĩnh vực để không bị rối.</p>
    <Tabs items={[
      { key: 'faq', label: 'Câu hỏi & trả lời', children: <CrudPage resource="faqs" title="Câu hỏi & trả lời" fetchOnEdit modalWidth={800}
        fields={[{ name: 'categoryId', label: 'Lĩnh vực', type: 'select', required: true, optionsFrom: { resource: 'faq-categories' }, tableRender: (_v, r) => r.category?.name }, { name: 'question', label: 'Câu hỏi', required: true }, { name: 'answerHtml', label: 'Câu trả lời', type: 'rich', required: true }, sort, enabled]} extraColumns={[placeholderCol]} /> },
      { key: 'cat', label: 'Lĩnh vực', children: <CrudPage resource="faq-categories" title="Lĩnh vực" fields={[{ name: 'name', label: 'Tên lĩnh vực', required: true }, { name: 'icon', label: 'Biểu tượng', help: 'Ví dụ: home, id-card, siren, flame, car, clock' }, sort, enabled]} /> },
    ]} />
  </div>
);

export const Services = () => (
  <CrudPage resource="services" title="Dịch vụ hành chính" modalWidth={800}
    hint="Chỉ hiển thị thông tin và dẫn người dân sang trang đăng ký. Nếu có “Đường dẫn dịch vụ” mà chưa tải mã QR riêng, ứng dụng tự tạo mã QR từ đường dẫn."
    fields={[
      { name: 'name', label: 'Tên dịch vụ', required: true }, { name: 'summary', label: 'Tóm tắt (hiện ở danh sách)', inTable: false },
      { name: 'description', label: 'Mô tả thủ tục', type: 'textarea', inTable: false },
      { name: 'url', label: 'Đường dẫn dịch vụ (trang đăng ký)', help: 'Ví dụ https://dichvucong.gov.vn/…', tableRender: (v) => (v ? 'Có' : <Tag color="red">Chưa có</Tag>) },
      { name: 'qrUrl', label: 'Ảnh mã QR riêng (tùy chọn)', type: 'image', inTable: false },
      { name: 'attachmentName', label: 'Tên tài liệu đính kèm', inTable: false }, { name: 'attachmentUrl', label: 'Đường dẫn tải tài liệu đính kèm', inTable: false },
      { name: 'color', label: 'Màu biểu tượng', type: 'select', inTable: false, options: ['green', 'orange', 'purple', 'blue', 'red'].map((c) => ({ value: c, label: c })) },
      sort, enabled]} extraColumns={[placeholderCol]} />
);

export const FeedbackCategories = () => (
  <CrudPage resource="feedback-categories" title="Loại phản ánh" hint="Danh sách “Loại phản ánh” người dân chọn khi gửi phản ánh."
    fields={[{ name: 'name', label: 'Tên loại', required: true }, sort, enabled]} />
);

const newsStatus = [{ value: 'DRAFT', label: 'Bản nháp' }, { value: 'PUBLISHED', label: 'Xuất bản' }];
export const News = () => (
  <div>
    <div className="page-head"><h2>Tin tức ANTT</h2></div>
    <Tabs items={[
      { key: 'n', label: 'Bài viết', children: <CrudPage resource="news" title="Bài viết" fetchOnEdit modalWidth={900}
        hint="Bài ở trạng thái “Bản nháp” hoặc có giờ xuất bản trong tương lai sẽ chưa hiện cho người dân. Tin ghim hiển thị lên đầu."
        defaults={{ status: 'DRAFT' }}
        fields={[
          { name: 'title', label: 'Tiêu đề', required: true },
          { name: 'categoryId', label: 'Chuyên mục', type: 'select', required: true, optionsFrom: { resource: 'news-categories' }, tableRender: (_v, r) => r.category?.name },
          { name: 'status', label: 'Trạng thái', type: 'select', required: true, options: newsStatus, width: 110, tableRender: (v) => <Tag color={v === 'PUBLISHED' ? 'green' : 'default'}>{v === 'PUBLISHED' ? 'Xuất bản' : 'Nháp'}</Tag> },
          { name: 'isPinned', label: 'Ghim tin nổi bật', type: 'switch', width: 100 },
          { name: 'publishAt', label: 'Giờ xuất bản', type: 'datetime', help: 'Để trống = xuất bản ngay khi chọn “Xuất bản”', tableRender: (v) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—') },
          { name: 'coverUrl', label: 'Ảnh đại diện', type: 'image', inTable: false },
          { name: 'summary', label: 'Tóm tắt (tối đa 500 ký tự)', type: 'textarea', inTable: false },
          { name: 'contentHtml', label: 'Nội dung', type: 'rich', inTable: false },
          { name: 'isMock', label: 'Loại', type: 'custom', tableOnly: true, tableRender: (v) => (v ? <Tag color="gold">Tin mẫu</Tag> : <Tag color="green">Thật</Tag>) },
        ]} /> },
      { key: 'c', label: 'Chuyên mục', children: <CrudPage resource="news-categories" title="Chuyên mục tin" fields={[{ name: 'name', label: 'Tên chuyên mục', required: true }, sort, enabled]} /> },
    ]} />
  </div>
);
