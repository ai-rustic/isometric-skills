# Ghép cảnh nhiều bước

> Đang chạy · Cập nhật 08/12/2026 · COMP-903

## Mục đích
Luồng này ghép asset mới và asset có sẵn thành một cảnh giải thích nhiều bước. Người xem bấm Trước/Sau để xem từng bước. Ví dụ: người dùng làm việc trên laptop, dữ liệu lên đám mây, đám mây lưu vào cơ sở dữ liệu.

## Sơ đồ
```mermaid
flowchart TD
  A[Người dùng kể câu chuyện cần giải thích] --> B[Agent chia câu chuyện thành 2 đến 6 bước]
  B --> C[Đặt các vật một lần cho cả cảnh]
  C --> D[Chọn vật hiện ở bước nào và vật di chuyển tới đâu]
  D --> E[Công cụ kiểm tra file mô tả cảnh]
  E --> F[Xuất một trang tự chứa và hình tĩnh từng bước]
  F --> G[Kiểm tra trên Chrome: bấm qua mọi bước ở nền sáng và tối]
  G --> H{Đạt?}
  H -- Chưa --> C
  H -- Đạt --> I[Giao trang và ảnh chụp từng bước]
```

## Các bước
1. **Chia bước** — Agent viết mỗi bước một tiêu đề ngắn và một câu chú thích.
2. **Đặt vật** — Agent đặt các vật một lần. Các bước chỉ làm vật hiện, ẩn hoặc di chuyển.
3. **Chọn hiện và di chuyển** — Agent ghi vật nào hiện ở bước nào, và vật bay tới vị trí nào ở mỗi bước.
4. **Kiểm tra file mô tả** — Công cụ dừng lại và liệt kê lỗi nếu một vật dùng số bước không có, hoặc một bước không hiện gì.
5. **Xuất trang** — Công cụ tạo một trang mở được từ ổ đĩa, không cần mạng. Trang có font, nút Trước/Sau, chấm bước và phím mũi tên. Chuyển động tắt khi máy đặt chế độ giảm chuyển động.
6. **Kiểm tra** — Công cụ kiểm tra bấm qua từng bước ở nền sáng và tối, kiểm vật bay không ra ngoài khung, kiểm chuyển động tắt đúng, và chụp ảnh từng bước.

## Giới hạn
- Chữ trên nút mặc định là tiếng Anh. Muốn tiếng Việt thì truyền nhãn khi xuất trang.

## Lịch sử thay đổi
| Ngày | Issue | Thay đổi |
|---|---|---|
| 08/12 | COMP-903 | Tạo luồng |
