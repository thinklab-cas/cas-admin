import { BoldOutlined, ItalicOutlined, LinkOutlined, OrderedListOutlined, UnorderedListOutlined, PictureOutlined, UndoOutlined } from '@ant-design/icons';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Button, Space, Upload } from 'antd';
import { useEffect } from 'react';
import { api, assetUrl, showError } from '../api';

/** Trình soạn thảo rich-text (TipTap). Nội dung được backend làm sạch HTML trước khi lưu. */
export function RichText({ value, onChange }: { value?: string; onChange?: (v: string) => void }) {
  const editor = useEditor({
    extensions: [StarterKit, Link.configure({ openOnClick: false }), Image],
    content: value ?? '',
    onUpdate: ({ editor: e }) => onChange?.(e.isEmpty ? '' : e.getHTML()),
  });
  useEffect(() => { if (editor && (value ?? '') !== editor.getHTML() && !editor.isFocused) editor.commands.setContent(value ?? '', false); }, [value, editor]);
  if (!editor) return null;
  const btn = (active: boolean, icon: React.ReactNode, run: () => void, title: string) => (
    <Button size="small" type={active ? 'primary' : 'default'} icon={icon} onClick={run} title={title} aria-label={title} />
  );
  return (
    <div style={{ border: '1px solid #d9d9d9', borderRadius: 8 }}>
      <Space wrap style={{ padding: 6, borderBottom: '1px solid #eee' }}>
        {btn(editor.isActive('bold'), <BoldOutlined />, () => editor.chain().focus().toggleBold().run(), 'In đậm')}
        {btn(editor.isActive('italic'), <ItalicOutlined />, () => editor.chain().focus().toggleItalic().run(), 'In nghiêng')}
        {btn(editor.isActive('heading', { level: 3 }), <b>H</b>, () => editor.chain().focus().toggleHeading({ level: 3 }).run(), 'Tiêu đề')}
        {btn(editor.isActive('bulletList'), <UnorderedListOutlined />, () => editor.chain().focus().toggleBulletList().run(), 'Danh sách gạch đầu dòng')}
        {btn(editor.isActive('orderedList'), <OrderedListOutlined />, () => editor.chain().focus().toggleOrderedList().run(), 'Danh sách đánh số')}
        {btn(editor.isActive('link'), <LinkOutlined />, () => {
          const url = window.prompt('Nhập đường dẫn (https://…)');
          if (url === null) return;
          url === '' ? editor.chain().focus().unsetLink().run() : editor.chain().focus().setLink({ href: url }).run();
        }, 'Chèn liên kết')}
        <Upload accept="image/jpeg,image/png,image/webp" showUploadList={false} beforeUpload={async (f) => {
          try { const fd = new FormData(); fd.append('file', f); const r = await api<{ url: string }>('/admin/uploads', { method: 'POST', form: fd }); editor.chain().focus().setImage({ src: assetUrl(r.url).startsWith('http') && !r.url.startsWith('/') ? r.url : r.url }).run(); } catch (e) { showError(e); }
          return false;
        }}>
          <Button size="small" icon={<PictureOutlined />} title="Chèn ảnh" aria-label="Chèn ảnh" />
        </Upload>
        {btn(false, <UndoOutlined />, () => editor.chain().focus().undo().run(), 'Hoàn tác')}
      </Space>
      <EditorContent editor={editor} className="rt-content" />
    </div>
  );
}
