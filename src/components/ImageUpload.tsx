import { PlusOutlined } from '@ant-design/icons';
import { Button, Image, Space, Upload, message } from 'antd';
import { useState } from 'react';
import { api, assetUrl, showError } from '../api';

/** Ô tải ảnh: giá trị là đường dẫn (/uploads/...). Tùy chọn nhập link ảnh ngoài. */
export function ImageUpload({ value, onChange }: { value?: string; onChange?: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Space align="start" size={16} wrap>
      {value ? <Image src={assetUrl(value)} width={160} style={{ borderRadius: 8, objectFit: 'cover' }} /> : null}
      <Space direction="vertical" size={4}>
        <Upload
          accept="image/jpeg,image/png,image/webp" showUploadList={false}
          beforeUpload={async (file) => {
            if (file.size > 5 * 1024 * 1024) { message.error('Ảnh quá lớn, tối đa 5MB'); return Upload.LIST_IGNORE; }
            setBusy(true);
            try { const fd = new FormData(); fd.append('file', file); const r = await api<{ url: string }>('/admin/uploads', { method: 'POST', form: fd }); onChange?.(r.url); }
            catch (e) { showError(e); } finally { setBusy(false); }
            return false;
          }}
        >
          <Button icon={<PlusOutlined />} loading={busy}>{value ? 'Đổi ảnh' : 'Tải ảnh lên'}</Button>
        </Upload>
        {value ? <Button type="link" danger size="small" onClick={() => onChange?.('')}>Gỡ ảnh</Button> : null}
        <span style={{ color: '#667', fontSize: 12 }}>JPG, PNG hoặc WebP, tối đa 5MB</span>
      </Space>
    </Space>
  );
}
