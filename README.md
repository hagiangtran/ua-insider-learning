# UA Insider #1–#33 · Lộ Trình Chuyển Ngành UA Marketing

Trang web học tập tổng hợp **đầy đủ 33 bài viết `UA Insider #1` đến `UA Insider #33`** của tác giả **Long Phan | UA Insider**, được thiết kế riêng cho **người chuyển ngành từ YouTube / Video Editor sang làm UA Marketing**.

- **Nguồn bài gốc:** https://longphan28blog.substack.com/archive?sort=new
- **Tác giả gốc:** Long Phan | UA Insider *(mục đích học tập cá nhân, giữ nguyên ghi công và liên kết bài gốc ở từng bài)*
- **Trạng thái thu thập:** `33 / 33` bài gốc đầy đủ (0 bài paywall, 0 bài thiếu) + **`5` bài bổ sung thực chiến (`BS1`–`BS5`)**, **`154` hình ảnh & `28` video mẫu MP4 H.264 lưu offline** (`90` ảnh bài gốc + `16` ảnh Google Slides `BS2` + `17` ảnh Unity Ads `BS4` đã ẩn Slide 08 + `31` ảnh & `28` video gốc từ Notion `BS5`).

---

## Cách mở trang web để học trên máy tính

### Cách 1 (Nhanh nhất — không cần cài gì)
- **Nhấn đúp vào file `index.html`** (hoặc `start.bat`) để mở trực tiếp trên trình duyệt (Chrome / Edge / Firefox).
- Toàn bộ dữ liệu đã được đóng gói sẵn trong `data/site-data.js` và ảnh nằm trong `assets/images/` nên **không cần kết nối Internet** và không bị lỗi CORS khi mở qua `file://`.

### Cách 2 (Chạy bằng local server nếu muốn)
Mở PowerShell tại thư mục này và chạy:
```powershell
python -m http.server 8000
```
Sau đó mở trình duyệt tại `http://localhost:8000`.

---

## Các tính năng chính

1. **Tách bạch rõ 2 lớp nội dung:**
   - **Nội dung gốc (Long Phan):** Giữ nguyên 100% đoạn văn, tiêu đề, danh sách, hình ảnh/biểu đồ gốc kèm liên kết về bài Substack gốc.
   - **Góc nhìn UA Marketer (cho người xuất thân YouTube/Video Editor):** Vẫn dùng ẩn dụ quen thuộc (CTR, thumbnail, retention curve, A/B test, brief...) để dễ hiểu, nhưng toàn bộ hướng dẫn thực hành tập trung vào công việc của **UA Marketer**: đọc chỉ số (CPI, IPM, ROAS, LTV, eCPM), tối ưu/scale campaign, viết brief & đánh giá creative cho team editor, làm việc với MMP/SKAN/Policy/Fraud/Monetization.
2. **Chế độ đọc linh hoạt:** `Song song` (Gốc + Giải thích) / `Chỉ gốc` / `Tóm tắt`.
3. **Từ điển UA tích hợp (80 thuật ngữ):** Tra cứu riêng hoặc di chuột/bấm trực tiếp lên thuật ngữ gạch chân ngay trong bài học, Slides và Sheets (có nút bật/tắt `Tooltip`).
4. **Lộ trình 7 chặng (#1 → #33) + Nhóm Bổ sung (`BS1`–`BS5`):**
   - Đánh dấu đặc biệt **Chặng 4 (`#13–#18`)** là chặng trọng tâm vận hành Ads, AI & quản trị Creative Strategy cho UA Marketer.
   - Nhóm **Bổ sung · Thực chiến & AI** (tách bạch rõ với 33 bài gốc): `BS1` (Launch & Scale Google Ads), `BS2` (Set up Firebase / MMP / AppsFlyer — 16 slide tương tác), `BS3` (Quy trình test game/app & bảng Benchmark 2 sheet kèm Toàn màn hình), `BS4` (Unity Ads Playbook — 24 slide tương tác, đã ẩn bảo mật Slide 08), `BS5` (Seedance 2.0 AI Creative — công thức token, prompt chuẩn & 5 Case Study).
5. **Xem ảnh siêu nét + Lightbox phóng to:** Nhấn vào bất kỳ ảnh/sơ đồ nào để mở trình xem ảnh hỗ trợ phóng to `100%–250%` đúng pixel gốc.
5. **Theo dõi tiến độ & học cá nhân:** Lưu tự động trong `localStorage` của trình duyệt (bài đã học xong `X/33`, bookmark, ghi chú cá nhân, kết quả quiz, giao diện Sáng/Tối).
6. **Tìm kiếm toàn văn (`Ctrl+K`):** Tìm nhanh trong tiêu đề, nội dung gốc, phần giải thích và từ điển.
7. **Kiểm tra dữ liệu (Manifest):** Vào `📋 Kiểm tra dữ liệu` ở sidebar hoặc Trang chủ để đối chiếu trạng thái, số từ, số ảnh local và link gốc của cả 33 bài.

---

## Cấu trúc thư mục

```text
├── index.html              # Giao diện chính của trang web
├── start.bat               # Nút mở nhanh trên Windows
├── css/styles.css          # Giao diện Sáng/Tối, responsive, typography tiếng Việt
├── js/app.js               # Toàn bộ logic tìm kiếm, tooltip, quiz, tiến độ, ghi chú
├── assets/
│   ├── images/             # 154 ảnh gốc offline (90 bài gốc + 16 BS2 + 17 BS4 + 31 BS5)
│   └── videos/             # 28 video mẫu MP4 H.264 của BS5 (Seedance 2.0)
└── data/
    ├── manifest.json       # Báo cáo kiểm soát tính đầy đủ 33 bài gốc & hình ảnh
    ├── glossary.json       # Từ điển 80 thuật ngữ UA & AI cho người chuyển ngành
    ├── lessons/            # 33 bài gốc + 5 bài bổ sung hoàn chỉnh (JSON)
    ├── raw/                # Nội dung gốc nguyên bản (tách riêng)
    ├── guides/             # Lớp giải thích góc nhìn UA Marketer (168 callout, 156 câu quiz)
    └── site-data.js        # Bundle dữ liệu cho chế độ mở trực tiếp file://
```

> Lưu ý: Tiến độ học, bookmark và ghi chú được lưu trong `localStorage` của từng trình duyệt trên máy của bạn (không gửi lên máy chủ nào).
