**Tiếng Việt** · [English](docs/README.en.md) · [简体中文](docs/README.zh.md) · [Français](docs/README.fr.md) · [Русский](docs/README.ru.md)

# Sài Gòn Pixel Core

Một trò chơi đi cảnh bằng tiếng Việt của **Danny Phan**, nối tiếp *Hanoi Nếp Giấy*. Qua năm chương và hai mươi địa điểm, Dũng hoặc Trang đi từ hàng hiên trên đường Lê Duẩn đến cuộc hẹn bên hồ. Con dấu giữ lại đường nét đặc trưng của mỗi địa danh. Tấm ảnh giữ lại góc mà người chơi đã chọn để dừng chân.

**[Chơi trên trình duyệt](https://dankezo.github.io/sai-gon-pixel-core/)** · [Xem trailer gameplay](https://dankezo.github.io/sai-gon-pixel-core/media/mot-vong-sai-gon.mp4) · [Hồ sơ mỹ thuật](docs/art-direction.md) · [Bộ tư liệu báo chí](docs/press.md)

![Trang trên vỉa hè trước chung cư 42 Nguyễn Huệ, với các ô ban công sáng đèn và xe chạy dưới lòng đường](docs/nguyen-hue-scene.webp)

*Chung cư 42 Nguyễn Huệ, 18:25 trong game. Ảnh lấy trực tiếp từ Canvas. Dãy ban công ở hậu cảnh, người đi bộ trên vỉa hè, xe chạy dưới lòng đường ở tiền cảnh.*

## Nhà thờ Đức Bà được dựng từ bốn mảnh

Hai tháp chuông cho người đi đường nhận ra nhà thờ từ xa. Ở kích thước sprite, chi tiết dễ mất nhất lại là khoảng trời giữa hai đỉnh tháp. Khi chuẩn bị hình, công cụ Python dùng OpenCV và Pillow để cắt theo đường viền rồi tách riêng tháp tây, tháp đông, đầu hồi và khối tường giữa. Mỗi mảnh có hai bộ tọa độ, một để lấy hình từ atlas, một để đặt nó vào mặt đứng. [Công cụ cắt](tools/cut-facades.py) · [Tọa độ bốn mảnh](src/facades.json)

![Ba hình từ dữ liệu thật: atlas chứa bốn mảnh nhà thờ, mặt đứng đã lắp ráp và mặt nạ vật liệu RGB](docs/duc-ba-facade.webp)

Từ trái sang phải là **atlas 364 × 383 px**, **mặt đứng 282 × 383 px** và **mặt nạ cùng kích thước với mặt đứng**. Có thể thấy đầu hồi nằm ở mép phải atlas rồi trở về đúng chỗ giữa hai tháp. Việc ráp chỉ diễn ra khi tải công trình. Sau đó, kênh đỏ và xanh lam điều khiển nét hứng sáng và phần khuất, còn kênh xanh lục đánh dấu những vùng có thể sáng như cửa kính. Vì vậy cửa có thể lên đèn lúc chạng vạng mà vẫn giữ màu gạch ở hai bên. [Mã ráp mặt đứng](src/facades.ts) · [Shader ánh sáng](src/light-pass.ts)

## Khi camera đi ngang 100 pixel

Với quãng đường đó, hai lớp mây dịch khoảng **8 và 18 pixel**, chưa tính gió. Hai lớp đường chân trời dịch **29 và 45 pixel**. Mặt tiền cắt từ atlas dịch khoảng **86 pixel**. Tọa độ của từng lớp được làm tròn đến pixel trước khi vẽ. Nhờ chênh lệch này, người chơi thấy mình vừa đi qua một thân cây dù hai tháp chuông ở xa vẫn còn trong khung. [Phép chiếu và thứ tự vẽ](src/art.ts)

Mặt tiền có thể trượt theo phối cảnh, còn vị trí tương tác được tính trong tọa độ của phố. Một góc selfie cần đạt hai điều kiện. Người chơi phải nhìn rõ địa danh qua khung ngắm và có chỗ dừng chân giữa dòng người. Bộ kiểm thử chạy qua cả 20 phố, yêu cầu tâm góc chụp cách biên bản đồ ít nhất 88 đơn vị thế giới và kiểm tra khoảng trống với gốc cây, người đứng chụp, quầy ăn và lối ra. [Bố trí vỉa hè](src/world.ts) · [Kiểm thử khoảng cách](tests/world.test.ts) · [Kiểm thử khung hình](tests/composition.py)

## Những quyết định ảnh hưởng đến khung hình

- **Ánh sáng trên điện thoại.** Với thiết bị có con trỏ chính dạng cảm ứng thô, game dùng Canvas 2D. Mặt nạ của công trình được chuẩn bị thành hai lớp sáng và kính để trộn khi vẽ. Trên thiết bị phù hợp, WebGL 2 đọc trực tiếp ảnh màu và mặt nạ. Cả hai cách dùng chung hình dáng công trình. [Hai cách vẽ cùng mặt tiền](src/facades.ts) · [Điều kiện chọn bộ dựng](src/light-pass.ts)
- **Đổi phố.** Game giữ cảnh cũ đến khi tranh cảnh mới sẵn sàng, vẽ khung đầu rồi mới để lộ phố mới. Sau đó trình duyệt tranh thủ tải trước tranh và nhân vật cho tối đa hai phố kế tiếp. Mỗi lần vào phố có một mã lượt để hình tải về muộn không ghi đè phố người chơi vừa chọn. [Luồng vào phố](src/main.ts) · [Bài thử mạng chậm](tests/trial_transition.py)
- **Chuyển động của Trích.** Nhân vật câu cá dùng các ô sprite 112 × 112 px. Đầu cần có tọa độ riêng trong từng tư thế. Dây câu nối điểm ấy với phao và giảm độ chùng khi người chơi kéo trúng nhịp. Cảnh ven hồ và minigame cùng gọi một hàm vẽ dây nên hai cảnh giữ được điểm nối ở đầu cần. [Dây câu](src/fishing-line.ts) · [Minigame](src/activities.ts) · [Cảnh bên hồ](src/lake.ts)
- **Chân dung trong album.** Khi người chơi dùng ảnh riêng, một Web Worker chạy mô hình tách nền trên thiết bị. Ảnh chân dung được thu về tối đa 160 px ở cạnh dài và giảm còn tối đa 40 màu lấy từ chính chủ thể. Album lưu ảnh đã ghép vào IndexedDB. [Xử lý chân dung](src/personal-portrait.ts) · [Khung ngắm](src/selfie.ts) · [Lưu ảnh](src/save.ts)

## Dựng dự án và kiểm tra

Dùng Node.js 24 và chạy hai lệnh sau từ thư mục gốc.

```sh
npm ci
npm run dev
```

`npm test` chạy các bài kiểm thử luật chơi và bố cục. `npm run build` kiểm tra kiểu TypeScript, dựng bản web trong `dist/` và tạo bản chơi độc lập `dist/choi-ngay.html`. Để kiểm tra thay đổi về tốc độ vẽ, bài đo nhịp khung hình ghi **125 khoảng giữa các khung** trên mỗi tuyến và báo cả phân vị 95. Chỉ so hai lần đo khi dùng cùng trình duyệt, tuyến đường và kích thước màn hình. [Bài đo khung hình](tests/frame_pacing.py) · [Đóng gói bản độc lập](tools/portable.mjs)

## Tác giả và giấy phép

[Danny Phan](https://dannyphan.me/) · [Thăm Hà Nội trong Nếp Giấy](https://dankezo.github.io/nep-giay/)

Mã nguồn trò chơi do dự án sở hữu được phát hành theo [MIT](LICENSE). Ảnh tư liệu, nhạc, bản thu, âm thanh và phông chữ có điều kiện sử dụng riêng. Từng ảnh thật trong sổ đều có liên kết đến tác giả và giấy phép. [Nguồn ảnh tư liệu](src/place-photos.json) · [Nhạc](public/music/credits.txt) · [Hiệu ứng âm thanh](public/sfx/CREDITS.txt) · [Phông VT323](public/VT323-OFL.txt).

Mèo xoay ở Đường Sách dùng mô hình **Oiiaioooooiai Cat** của Zhuier theo CC BY 4.0. Trò chơi dùng bản đóng gói của Aurora Viewer và kết xuất lại thành 24 khung hình trong suốt. [Mô hình gốc](https://sketchfab.com/3d-models/oiiaioooooiai-cat-30d27bf7fb224849b76e208a6eccdb36) · [Bản đóng gói](https://github.com/Aurora-Viewer/Aurora-Viewer/blob/abf39102c2ddf48925774d7a4748ccb6aca429ee/assets/models/spinning-cat.glb) · [Giấy phép](https://creativecommons.org/licenses/by/4.0/).

Tách nền sử dụng [MediaPipe Selfie Segmentation, bản ONNX](https://huggingface.co/onnx-community/mediapipe_selfie_segmentation/tree/be49485c8e027524be38591817fc5cd31bd9d00e) (Apache 2.0) và [ONNX Runtime Web 1.22](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) (MIT). [Giấy phép và thông báo đi kèm](public/portrait-engine/).
