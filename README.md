# Sổ tập gym (PWA cho iPhone)

Web app chạy offline, cài lên màn hình chính iPhone qua Safari. Không cần Mac, không cần cài Node/Python.

## Cấu trúc

| File | Nội dung |
|---|---|
| `index.html` | Khung trang, đồng hồ nghỉ, tab bar |
| `js/data.js` | **Danh sách bài tập** (sửa/thêm bài ở đây), mục tiêu hằng ngày |
| `js/logic.js` | Logic thuần: tính loại buổi theo ngày (kể cả lùi lịch), gợi ý tăng tạ |
| `js/plan.js` | Danh sách bài sửa được trong app (lưu ở `settings.plan`) |
| `js/remind.js` | Tạo file lịch .ics để nhắc tập |
| `js/metrics.js` | Logic thuần: mục tiêu ăn uống, trung bình tuần, thống kê, quy tắc điều chỉnh |
| `js/nutrition.js` | Logic thuần: BMR Katch–McArdle, TDEE, calo + đạm / tinh bột / béo theo ngày tập / ngày nghỉ, chia theo bữa |
| `js/chart.js` | Biểu đồ đường SVG |
| `js/backup.js` | Đọc / kiểm tra / gộp file sao lưu JSON |
| `js/store.js` | Lưu trên máy (`localStorage`, khoá `gymlog`, cùng cấu trúc với bản web cũ) |
| `js/timer.js` | Đồng hồ nghỉ: bíp khi hết giờ, giữ màn hình sáng |
| `js/app.js` | Giao diện 3 tab |
| `css/style.css` | Giao diện, tự theo chế độ sáng/tối của máy |
| `sw.js`, `manifest.webmanifest`, `icons/` | Để cài lên màn hình chính và chạy offline |
| `tests.html` | Test cho 2 phần logic dễ sai — mở trong trình duyệt để chạy |

## Xem thử trên máy tính

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```
Mở http://localhost:8080 (app) và http://localhost:8080/tests.html (test).

## Đưa lên iPhone (GitHub Pages, miễn phí)

1. Tạo tài khoản GitHub → **New repository** (ví dụ `so-tap-gym`, để Public).
2. Trong repo: **Add file → Upload files**, kéo thả **toàn bộ nội dung** thư mục này (cả thư mục `js`, `css`, `icons`). Bấm **Commit**.
3. **Settings → Pages** → Source: *Deploy from a branch*, Branch: `main` / `(root)` → Save. Chờ 1–2 phút.
4. Trên iPhone, mở **Safari** tới `https://<tên-github>.github.io/so-tap-gym/`.
5. Bấm nút **Chia sẻ** → **Thêm vào MH chính**. Từ giờ **luôn mở app từ biểu tượng** này.

Khi sửa code: upload lại file đã sửa, tăng `VERSION` trong `sw.js` (v1 → v2), rồi đóng hẳn app và mở lại.

## Lưu ý trên iPhone

- Dữ liệu nằm **trong app ở màn hình chính** — tách biệt với tab Safari, và gắn với địa chỉ web. Muốn đổi địa chỉ / đổi máy: Cài đặt → **Lưu file sao lưu** → "Lưu vào Tệp", rồi ở app mới chọn **Khôi phục**.
- Nên sao lưu mỗi tuần; tab Cài đặt hiện ngày sao lưu gần nhất.
- iPhone **không hỗ trợ rung** từ web. Hết giờ nghỉ sẽ **bíp 3 tiếng** (gạt công tắc im lặng thì không kêu) và thanh đồng hồ chuyển đỏ.
- Khi khoá màn hình, đồng hồ vẫn tính đúng nhưng không kêu; mở lại sẽ thấy "Vào hiệp!". App giữ màn hình sáng trong lúc đếm (iOS 16.4+).

## Lộ trình

- [x] **Giai đoạn 1:** dữ liệu bài tập, chu kỳ + lùi lịch, màn hình Hôm nay, gợi ý tăng tạ, đồng hồ nghỉ, lưu trên máy, test.
- [x] **Giai đoạn 2:** thẻ Cơ thể & ăn uống, tab Tiến độ với biểu đồ (chạm để xem từng điểm), bảng mức tạ, gợi ý điều chỉnh khi 3 tuần không giảm.
- [x] **Giai đoạn 3:** sửa mục tiêu, sao lưu (file .json / sao chép), khôi phục (chọn file / dán, gộp hoặc thay toàn bộ, nhập được dữ liệu bản web cũ), biểu tượng app.
- [x] **Giai đoạn 4a:** sửa danh sách bài trong app (thêm / sửa / xoá / đổi thứ tự, giữ lịch sử theo id).
- [x] **Giai đoạn 4b:** nhắc tập qua app Lịch của iPhone (file .ics 8 tuần tới, không cần máy chủ).
- [x] **Giai đoạn 5:** thẻ "Ăn hôm nay" (Katch–McArdle, cho skinny fat), ô % mỡ, nút Sửa / Thêm bài ngay trên màn hình Hôm nay, chu kỳ tính từ 02/12/2026. Ghi calo / đạm / tinh bột; bỏ vòng bụng, bước chân, ghi chú (biểu đồ % mỡ thay cho vòng bụng).
- [ ] **Giai đoạn 4c:** đồng bộ nhiều máy (Supabase / Firebase — cần tài khoản).
