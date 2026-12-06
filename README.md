# Một vòng Sài Gòn

Một game pixel đi cảnh bằng tiếng Việt. Xuống sân bay với Dũng hoặc Trang, nhận lá thư của Trích, ghé hai mươi địa điểm rồi gặp lại nhóm bạn lúc xế chiều ở bờ hồ.

**[Chơi ngay trên trình duyệt](https://dankezo.github.io/sai-gon-pixel-core/)** · [Thăm Hà Nội trong Nếp Giấy](https://dankezo.github.io/nep-giay/)

![Màn mở đầu của Một vòng Sài Gòn](docs/mo-dau.webp)

## Chọn cách đi

- **Khám phá** cho phép chọn bất kỳ phố nào trên bản đồ. Có thể ghé bờ hồ ngay sau màn hướng dẫn.
- **Phiêu lưu** mở từng phố khi đã đủ dấu, ảnh, món ăn và nhiệm vụ của phố hiện tại. Dấu chấm than màu vàng trên bản đồ giúp tìm những việc còn dang dở.

Nhặt máy ảnh trên ghế ở Lê Duẩn, tìm bốn góc khung ngắm trên vỉa hè và dành một kiểu phim cho mỗi bức selfie. Trên Đường Sách, hỏi bà Sáu về Mướp. Ở Bùi Viện, ghé sàn nhảy của Vy. Bên hồ có cây đàn, chiếc cần câu và một chỗ trên chiếu bài.

## Điều khiển

Đi bằng **← →** hoặc **A D**, giữ **Shift** để chạy, nhấn **Space** để nhảy. Dùng **E** để trò chuyện hoặc tương tác, **C** cho máy ảnh, **R** để gọi xe, **Q** để xuống xe. Mở sổ bằng **B**, bản đồ bằng **M**, tạm dừng bằng **P**. Trên điện thoại có nút cảm ứng và lựa chọn cần gạt ở đầu hành trình.

## Chạy trên máy

Dự án phát hành bằng Node.js 24 với npm. Từ thư mục dự án, chạy lần lượt các lệnh sau.

```sh
npm ci
npm run dev
```

`npm test` kiểm tra chuyển động và bố trí màn chơi. `npm run build` kiểm tra TypeScript và tạo bản phát hành trong `dist/`. Các bài chơi thử bằng trình duyệt nằm trong [tests](tests/).

## Tác giả và giấy phép

Mã nguồn trò chơi do dự án sở hữu được phát hành theo [MIT](LICENSE). Ảnh tư liệu, nhạc, bản thu, âm thanh và phông chữ có điều kiện sử dụng riêng. Từng ảnh thật trong sổ đều có liên kết đến tác giả và giấy phép. [Nguồn ảnh tư liệu](src/place-photos.json) · [Nhạc](public/music/credits.txt) · [Hiệu ứng âm thanh](public/sfx/CREDITS.txt) · [Phông VT323](public/VT323-OFL.txt).

Mèo xoay ở Đường Sách dùng mô hình **Oiiaioooooiai Cat** của Zhuier theo CC BY 4.0. Trò chơi dùng bản đóng gói của Aurora Viewer và kết xuất lại thành 24 khung hình trong suốt. [Mô hình gốc](https://sketchfab.com/3d-models/oiiaioooooiai-cat-30d27bf7fb224849b76e208a6eccdb36) · [Bản đóng gói](https://github.com/Aurora-Viewer/Aurora-Viewer/blob/abf39102c2ddf48925774d7a4748ccb6aca429ee/assets/models/spinning-cat.glb) · [Giấy phép](https://creativecommons.org/licenses/by/4.0/).
