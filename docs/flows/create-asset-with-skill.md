# Tạo asset mới bằng skill

> Đang chạy · Cập nhật 08/12/2026 · COMP-903

## Mục đích
Luồng này giúp một agent vẽ một vật isometric mới từ một câu yêu cầu bằng lời. Vật mới có cùng phong cách với bộ asset có sẵn. Ví dụ: người dùng gõ "vẽ cái laptop", agent trả về hình laptop cho nền sáng và nền tối.

## Sơ đồ
```mermaid
flowchart TD
  A[Người dùng yêu cầu vẽ một vật] --> B[Agent đọc quy tắc phong cách và quy trình]
  B --> C[Tách vật thành 2 đến 6 khối cơ bản]
  C --> D[Chọn kích thước theo thang tỉ lệ, chọn màu theo vai trò]
  D --> E[Vẽ chi tiết lên mặt khối]
  E --> F[Viết vật thành một hàm trong file mô tả]
  F --> G[Xuất hình sáng, tối và trang so sánh với asset cũ]
  G --> H[Kiểm tra trên Chrome không giao diện]
  H --> I{Mọi phép kiểm đạt và nhìn cùng phong cách?}
  I -- Chưa --> J[Sửa một điểm]
  J --> G
  I -- Đạt --> K[Giao hình và ảnh chụp sáng, tối]
```

## Các bước
1. **Nhận yêu cầu** — Người dùng nêu tên vật cần vẽ. Agent mở skill vẽ asset.
2. **Đọc quy tắc** — Agent đọc quy tắc phong cách: góc 30°, độ dày viền, bảng màu, độ bo góc, bóng đổ, thang tỉ lệ, nhãn. Mỗi quy tắc có số đo cụ thể.
3. **Tách khối** — Agent ghi ra danh sách phần, khối dùng và kích thước. Ví dụ: laptop gồm tấm đáy dẹt, màn hình nghiêng ra sau, và bàn phím vẽ trên mặt đáy.
4. **Chọn kích thước và màu** — Agent so vật với nhân vật mẫu cao 50 đơn vị. Agent chọn một màu chính theo ý nghĩa, ví dụ màu xanh dương cho dữ liệu và mạng.
5. **Vẽ chi tiết** — Agent vẽ đèn, khe, chữ, màn hình lên mặt trước trước, rồi mặt trên, rồi mặt bên.
6. **Viết hàm** — Agent chép file mẫu và viết vật thành một hàm. Hàm khai báo khối bao, bóng đổ và cách vẽ.
7. **Xuất hình** — Công cụ xuất một file hình cho nền sáng, một file cho nền tối, và một trang đặt vật mới cạnh asset cũ.
8. **Kiểm tra** — Công cụ kiểm tra mở trang trên Chrome không giao diện. Công cụ báo lỗi trang, hình bị cắt khung, thứ tự che sai, màu ngoài bảng màu, viền sai màu, thiếu bóng đổ, hình xoay lệch góc. Công cụ chụp ảnh sáng và tối.
9. **Sửa và lặp** — Agent xem ảnh, so với asset cũ, sửa từng điểm rồi chạy lại. Thường cần 1 đến 3 vòng. Vật có hình mềm như đám mây có thể cần nhiều vòng hơn.

## Giới hạn
- Phép kiểm tự động chỉ bắt lỗi kỹ thuật. Agent vẫn phải xem ảnh để đánh giá vật có dễ nhận ra không.
- Thứ tự che dựa trên khối bao. Hai vật có khối bao giao nhau có thể che sai ở ca hiếm.
- Công cụ kiểm tra cần Node 22 trở lên và Chrome.

## Lịch sử thay đổi
| Ngày | Issue | Thay đổi |
|---|---|---|
| 08/12 | COMP-903 | Tạo luồng. Phiên agent mới vẽ được laptop, cơ sở dữ liệu, đám mây |
