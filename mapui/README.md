# Bản đồ Bệnh viện — MapUI

Demo tìm đường nội bộ trong bệnh viện, hiển thị bằng SVG với thuật toán Dijkstra.

## Yêu cầu

- [Node.js](https://nodejs.org/) >= 18
- npm (đi kèm Node.js)

## Cài đặt & Chạy

```bash
# 1. Vào thư mục project
cd mapui

# 2. Cài dependencies
npm install

# 3. Chạy dev server
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`

## Cấu trúc thư mục

```
mapui/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx          # Entry point
    ├── App.tsx           # Root component
    ├── index.css         # Tailwind + CSS variables
    ├── assets/
    │   └── t1_...png     # Ảnh sơ đồ tầng
    └── pages/
        └── HospitalMap.tsx  # Toàn bộ logic map
```

## Tính năng

- **Tìm đường** — chọn phòng bắt đầu và kết thúc, hiển thị lộ trình ngắn nhất (Dijkstra)
- **Pan & Zoom** — kéo để di chuyển, cuộn chuột để zoom
- **Edit Mode** — bật chế độ sửa để kéo chỉnh vị trí phòng và node cho khớp sơ đồ thực tế
  - Kéo phòng để di chuyển
  - Kéo góc xanh (dưới phải) để resize
  - Kéo node cam để di chuyển điểm điều hướng
  - Nhấn **Copy JSON** để lấy dữ liệu đã chỉnh, paste vào `HospitalMap.tsx` để lưu vĩnh viễn
  - Dữ liệu chỉnh sửa được lưu tự động vào `localStorage` (không mất khi F5)
  - Nhấn **Reset** để về dữ liệu gốc

## Các lệnh khác

```bash
# Build production
npm run build

# Preview bản build
npm run preview
```
