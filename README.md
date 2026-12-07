**Tiếng Việt** · [English](docs/README.en.md) · [简体中文](docs/README.zh.md) · [Français](docs/README.fr.md) · [Русский](docs/README.ru.md)

# Sài Gòn Pixel Core

Game pixel đi cảnh bằng tiếng Việt, dựng từ 20 địa điểm ở Sài Gòn. Kiến trúc, tán cây, nhân vật và ánh sáng được dựng thành các lớp riêng để cùng chuyển động khi người chơi đi qua phố.

[Chơi trên trình duyệt](https://dankezo.github.io/sai-gon-pixel-core/) · [Trailer 48 giây](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4) · [Hồ sơ dựng hình](docs/art-direction.md) · [Tư liệu báo chí](docs/press.md)

![Màn mở đầu với máy bay ngang đường chân trời Sài Gòn](docs/mo-dau.webp)

## Chỉ đạo mỹ thuật

- **Kiến trúc để định hướng.** Lam của Dinh Độc Lập, hai tháp Nhà thờ Đức Bà và các ô ban công của chung cư 42 Nguyễn Huệ tạo hình dáng riêng cho từng phố. Cây, xe đẩy và quầy hàng tạo nhịp cho lớp vỉa hè. Góc chụp và điểm tương tác cần có khoảng trống để đọc được nhân vật.
- **Màu kể giờ trong ngày.** Trời sáng ở trung tâm, tím hồng trên Nguyễn Huệ, xanh thẫm ven sông. Mặt nước, cửa kính và tán lá bắt sáng ở những nhịp khác nhau. Lúc chuyển từ chiều sang đêm ở bờ hồ, bờ cát và cầu gỗ vẫn giữ đúng vị trí.
- **Chuyển động theo từng vật thể.** Phố có khung hình đi, chạy và nhảy của Dũng và Trang. Bên hồ, gảy đàn, thu dây câu và chia bài có chu kỳ riêng. Ánh sáng và chuyển động môi trường được ghép với những chu kỳ này trong lúc chạy game.

## Đường đi của hình ảnh

| Công đoạn | Trong dự án |
| --- | --- |
| Tách lớp từ tranh nguồn | Python, Pillow, NumPy và OpenCV xuất lớp WebP trong suốt, atlas mặt tiền và mặt nạ vật liệu. [Cắt lớp cảnh](tools/scene-layers.py) · [Tách mặt tiền](tools/cut-facades.py) |
| Dựng một khung phố | Canvas 2D vẽ trời, kiến trúc, phố, sprite và tiền cảnh. WebGL 2 xử lý ánh sáng theo mặt nạ vật liệu khi dùng được. Thiết bị cảm ứng dùng đường dựng ánh sáng bằng Canvas. [Ghép cảnh](src/art.ts) · [Ánh sáng](src/light-pass.ts) |
| Tổ chức màn chơi | Tọa độ địa danh, vật cản và vị trí tương tác đi cùng dữ liệu phố. Kiểm thử bố cục kiểm tra góc chụp và lối ra ở cả 20 địa điểm. [Dữ liệu địa điểm](src/locations.ts) · [Bố cục và va chạm](src/world.ts) · [Bài kiểm tra khung hình](tests/composition.py) |
| Tạo ảnh lưu niệm | Khung selfie dựng lại cảnh và ghép chân dung. Nếu chọn ảnh riêng, mô hình tách nền chạy ngay trên thiết bị. Trình duyệt chỉ lưu ảnh đã ghép vào album. [Khung ngắm](src/selfie.ts) · [Tách nền và phối màu](src/personal-portrait.ts) |

## Làm việc với mã nguồn

Dùng Node.js 24 và npm.

```sh
npm ci
npm run dev
npm test
npm run build
```

Bản dựng nằm trong `dist/`. Các công cụ chuẩn bị art nằm trong [tools](tools/), còn game đọc hình đã xuất từ [public/art](public/art/). Các bài kiểm thử trình duyệt nằm trong [tests](tests/). Trong game, mở **?** để xem điều khiển theo thiết bị.

## Tác giả và giấy phép

[Danny Phan](https://dannyphan.me/) · [Thăm Hà Nội trong Nếp Giấy](https://dankezo.github.io/nep-giay/)

Mã nguồn trò chơi do dự án sở hữu được phát hành theo [MIT](LICENSE). Ảnh tư liệu, nhạc, bản thu, âm thanh và phông chữ có điều kiện sử dụng riêng. Từng ảnh thật trong sổ đều có liên kết đến tác giả và giấy phép. [Nguồn ảnh tư liệu](src/place-photos.json) · [Nhạc](public/music/credits.txt) · [Hiệu ứng âm thanh](public/sfx/CREDITS.txt) · [Phông VT323](public/VT323-OFL.txt).

Mèo xoay ở Đường Sách dùng mô hình **Oiiaioooooiai Cat** của Zhuier theo CC BY 4.0. Trò chơi dùng bản đóng gói của Aurora Viewer và kết xuất lại thành 24 khung hình trong suốt. [Mô hình gốc](https://sketchfab.com/3d-models/oiiaioooooiai-cat-30d27bf7fb224849b76e208a6eccdb36) · [Bản đóng gói](https://github.com/Aurora-Viewer/Aurora-Viewer/blob/abf39102c2ddf48925774d7a4748ccb6aca429ee/assets/models/spinning-cat.glb) · [Giấy phép](https://creativecommons.org/licenses/by/4.0/).

Tách nền sử dụng [MediaPipe Selfie Segmentation, bản ONNX](https://huggingface.co/onnx-community/mediapipe_selfie_segmentation/tree/be49485c8e027524be38591817fc5cd31bd9d00e) (Apache 2.0) và [ONNX Runtime Web 1.22](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) (MIT). [Giấy phép và thông báo đi kèm](public/portrait-engine/).
