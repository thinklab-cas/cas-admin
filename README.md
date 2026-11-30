# cas-admin — Web quản trị Công an số

React 18 + Vite + Ant Design 5 + TanStack Query + TipTap + Leaflet. Gọi API qua đường dẫn tương đối `/api` (dev: vite proxy tới `VITE_PROXY_TARGET`, mặc định `http://localhost:3000`; production: Caddy proxy).

```bash
npm install            # build shared/ tự động
npm run dev            # http://localhost:5173 (cần cas-api đang chạy ở :3000)
npm run typecheck
npm run build          # → dist/
```
Docker: `docker build -t cas-admin .` (tĩnh + Caddy, dùng cùng `cas-api/deploy/docker-compose.yml`).
Tài liệu: `docs/02-admin-cms-spec.md` (đặc tả), `docs/05-huong-dan-su-dung-admin.md` (hướng dẫn sử dụng). Đăng nhập lần đầu bằng `superadmin` (dev: `123456`, do `npm run seed` ở cas-api tạo) → bắt buộc đổi mật khẩu.
