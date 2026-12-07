**Tiếng Việt** · [English](docs/README.en.md) · [简体中文](docs/README.zh.md) · [Français](docs/README.fr.md) · [Русский](docs/README.ru.md)

# Sài Gòn Pixel Core

Một game pixel đi cảnh bằng tiếng Việt. Xuống sân bay với Dũng hoặc Trang, nhận lá thư của Trích, ghé hai mươi địa điểm rồi gặp lại nhóm bạn lúc xế chiều ở bờ hồ.

**[Chơi ngay trên trình duyệt](https://dankezo.github.io/sai-gon-pixel-core/)** · [Xem trailer gameplay · 25 giây](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4) · [Bộ tư liệu báo chí](docs/press.md)

[![Xem trailer. Tấm ảnh của nhóm bạn bên hồ lúc xế chiều](docs/trailer.webp)](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4)

## Chọn cách đi

- **Khám phá** cho phép chọn bất kỳ phố nào trên bản đồ. Có thể ghé bờ hồ ngay sau đoạn sân bay. Cứ đi sang phải để vào phố, hoặc dừng ở biển để tập.
- **Phiêu lưu** mở từng phố khi đã đủ dấu, ảnh, món ăn và nhiệm vụ của phố hiện tại. Dấu chấm than màu vàng trên bản đồ giúp tìm những việc còn dang dở.

Nhặt máy ảnh trên ghế trước Dinh Độc Lập. Máy có hai kiểu phim. Đến góc selfie, bấm **C** hoặc chạm **Chụp** trên điện thoại. Ghé bàn đóng dấu để nạp phim. Trên Đường Sách, hỏi bà Sáu về Mướp. Ở Bùi Viện, ghé sàn nhảy của Vy. Bên hồ, chơi đàn với Mi và câu cá cùng Trích để mở máy ảnh vàng. Bạn có thể về phố giữa chừng và quay lại chơi tiếp.

Trong khung ngắm, chọn **Ảnh của bạn** để chọn tệp hoặc mở camera trước. Game xin quyền khi bạn chọn **Mở camera**, tắt camera sau khi lấy khung hình hoặc rời cửa sổ, rồi tách nền ngay trên thiết bị. Ảnh gốc chỉ nằm trong bộ nhớ xử lý. Album của trình duyệt lưu tấm ảnh đã ghép khi bạn bấm chụp. Sau khi chụp, chọn **Lưu ảnh** trên bản in hoặc mở lại ảnh trong album.

## Điều khiển

Đi bằng **← →** hoặc **A D**, giữ **Shift** để chạy, nhấn **Space** để nhảy. Dùng **E** để trò chuyện hoặc tương tác, **C** cho máy ảnh, **R** để lên xe ngay, **Q** để xuống xe. Mở sổ bằng **B**, bản đồ bằng **M**, xem gợi ý bằng **T**, tạm dừng bằng **P**. Trên điện thoại có nút cảm ứng và lựa chọn cần gạt ở đầu hành trình.

## Chạy trên máy

Dự án phát hành bằng Node.js 24 với npm. Từ thư mục dự án, chạy lần lượt các lệnh sau.

```sh
npm ci
npm run dev
```

`npm test` kiểm tra chuyển động và bố trí màn chơi. `npm run build` kiểm tra TypeScript và tạo bản phát hành trong `dist/`. Các bài chơi thử bằng trình duyệt nằm trong [tests](tests/).

## Tác giả và giấy phép

[Danny Phan](https://dannyphan.me/) · [Thăm Hà Nội trong Nếp Giấy](https://dankezo.github.io/nep-giay/)

Mã nguồn trò chơi do dự án sở hữu được phát hành theo [MIT](LICENSE). Ảnh tư liệu, nhạc, bản thu, âm thanh và phông chữ có điều kiện sử dụng riêng. Từng ảnh thật trong sổ đều có liên kết đến tác giả và giấy phép. [Nguồn ảnh tư liệu](src/place-photos.json) · [Nhạc](public/music/credits.txt) · [Hiệu ứng âm thanh](public/sfx/CREDITS.txt) · [Phông VT323](public/VT323-OFL.txt).

Mèo xoay ở Đường Sách dùng mô hình **Oiiaioooooiai Cat** của Zhuier theo CC BY 4.0. Trò chơi dùng bản đóng gói của Aurora Viewer và kết xuất lại thành 24 khung hình trong suốt. [Mô hình gốc](https://sketchfab.com/3d-models/oiiaioooooiai-cat-30d27bf7fb224849b76e208a6eccdb36) · [Bản đóng gói](https://github.com/Aurora-Viewer/Aurora-Viewer/blob/abf39102c2ddf48925774d7a4748ccb6aca429ee/assets/models/spinning-cat.glb) · [Giấy phép](https://creativecommons.org/licenses/by/4.0/).

Tách nền sử dụng [MediaPipe Selfie Segmentation, bản ONNX](https://huggingface.co/onnx-community/mediapipe_selfie_segmentation/tree/be49485c8e027524be38591817fc5cd31bd9d00e) (Apache 2.0) và [ONNX Runtime Web 1.22](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) (MIT). [Giấy phép và thông báo đi kèm](public/portrait-engine/).
