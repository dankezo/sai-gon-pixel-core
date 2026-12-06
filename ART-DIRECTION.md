# Mỹ thuật và thiết kế màn chơi · Một vòng Sài Gòn

## Pha 1 · Nghiên cứu và chẩn đoán

Trong bản trước, Dinh có viền gần đen chạy quanh mặt tiền, trong khi nhà phố phía sau dùng màu phấn và nhân vật chỉ có bóng hình chữ nhật. Ba lớp cho cảm giác được vẽ dưới ba điều kiện sáng khác nhau. Trang chọn chương còn thu nhỏ khung chơi trước khi người chơi nhìn thấy thành phố.

- Trong *Eastward*, Pixpil mô tả quy trình dựng vật thể từ pixel art rồi bổ sung thông tin bề mặt để ánh sáng trong game tác động lên tài sản. Ứng dụng ở đây là lấy màu môi trường làm điểm chung cho kiến trúc, người đi bộ, quầy và xe ở từng chương. [Phỏng vấn Pixpil](https://www.gamedeveloper.com/art/eastward-s-creators-share-insights-on-making-pixel-art-adventures)
- Trong *Replaced*, Sad Cat Studios dùng chuyển động nhân vật từng khung, ánh sáng và camera để truyền lực trong hoạt cảnh. Với Sài Gòn, chọn giữ nhịp bước, lấy đà, đáp và tóc chuyển động ngay khi nền đang trôi chậm. [Chia sẻ của Sad Cat Studios](https://news.xbox.com/en-us/2026/04/14/replaced-combat/)
- Bài hướng dẫn của Pedro Medeiros minh họa cách tốc độ tương đối giữa các lớp tạo chiều sâu. Ở đây cảnh quan dịch chậm, vật đứng trên lề phố bám tọa độ vật lý, lá bụi ở nhiều khoảng cách. [Parallax and Depth](https://lospec.com/pixel-art-tutorials/parallax-and-depth-by-pedro-medeiros)

## Pha 2 · Khóa bố cục và sắc độ

Mỗi khung có một công trình làm điểm nhìn chính. Để khoảng mở phía trên mái hoặc đỉnh tháp. Các mảng cây gần được phép tối thành khối lớn. Giảm tương phản ở đường chân trời, giữ vật liệu nhận diện trên mặt đứng. Chừa một dải lát liên tục dưới chân nhân vật và một khoảng sạch quanh mép bậc. Khi màn hình dọc, camera cắt hai biên tranh và giữ vùng chạy cùng hướng nhìn trước chân người chơi.

- Trung tâm buổi sớm dùng trời lam ngọc, đá kem, tán xanh đậm và ánh đào. Khối ngang và rèm hoa đá nhận diện Dinh, cặp tháp và gạch đỏ nhận diện Nhà thờ, cửa vòm và vàng lục nhận diện Bưu điện.
- Trung tâm chạng vạng dùng tím mận và cam mật. Bậc đá của Nhà hát, nhịp ban công Nguyễn Huệ và tháp đồng hồ Bến Thành tạo ba hình bóng khác nhau.
- Bờ sông ban đêm dùng chàm sâu cho mặt nước, cửa kính xanh lam và ánh đèn hổ phách. Các phản chiếu đứt theo phương ngang. Trụ dây văng, sân trực thăng và cụm khối tháp có dáng riêng.
- Chợ Lớn dùng vàng ấm, đỏ son, xanh men và bóng gỗ. Cảnh chợ cho phép nhiều chi tiết ở quầy hàng. Mái gốm và cửa hội quán dành vùng tương phản cao cho kiến trúc.
- Bến Nhà Rồng, Cầu Mống và Tân Định dùng bộ màu chiều tím hồng. Dáng rồng trên nóc, vòm thép xanh và tháp nhà thờ hồng là ba điểm đọc chính. Chuyển về không gian phố ở Tân Định.

## Pha 3 · Dựng cảnh và điều khiển ánh sáng

16 tranh mẫu ứng với 14 địa danh và hai đoạn hẻm. Bản chơi ghép các lớp nền xa, mặt đường và cụm cảnh hai bên. Ở Dinh, khu vườn phía sau mặt đứng được dựng lại, còn khối dinh và lá cờ có thể di chuyển độc lập. Nguồn phục dựng nằm trong `tools/art-source`. Chạy `tools/scene-layers.py` để xuất mặt nạ và vị trí đặt mỗi lớp.

Cây me và cây tán rộng phía trước người chơi có thân và ba cụm lá riêng. Khi người chơi đến gần chỗ đậu, chim rời cành. Ánh sáng lấy từ mặt cắt bóng cây do Blender tính trước và được đọc theo tọa độ phố ở từng khung. Bóng trên người đổi khi bước qua mép tán. Shader WebGL 2 chiếu sáng mặt tiền và nhân vật theo tọa độ phố, mặt nạ vật liệu và vị trí người chơi. Canvas 2D đảm nhiệm phần đổ màu khi trình duyệt thiếu WebGL 2.

## Pha 4 · Dáng người và ống kính

Dũng đội mũ xanh, mặc áo vàng đất. Trang buộc tóc cao, mặc áo đỏ. Mỗi người có tám hình cho các tư thế đứng, chạy, bật, đáp và ngồi xe. Ống kính dùng hai chân dung riêng. Mí mắt khép rồi mở trong khoảng 0,18 giây, khoảng nghỉ giữa hai lần chớp thay đổi. Vai nhô nhẹ theo hơi thở. Người chơi kéo để căn khung, đổi bên hoặc chỉnh cỡ người và có thể lưu nhiều ảnh cùng địa danh. Ảnh trong sổ giữ đúng khung đã chụp.

## Pha 5 · Chơi trọn một phố

Màn đầu cho chọn Dũng hoặc Trang, cách điều khiển cảm ứng và vòng tập ngay tại Lê Duẩn. Máy ảnh trên bậc ghế mở khóa chụp tự sướng. Mỗi phố có họa tiết dấu riêng. Bước qua mép phố để sang màn, đi ngược để về phố liền trước, hoặc dùng sổ chọn một phố đã ghé. Mười hai dấu chính mở bãi cát ven hồ. Ở đó, người chơi chụp ảnh nhóm bằng máy vỏ đồng và nằm võng trước khi nhận chứng nhận.

## Pha 6 · Thử thách và tư liệu

Có thể nhờ bậc cao tránh chó, nhảy né cú lao của kẻ trộm, nhận ra món ăn qua cách người bán chuẩn bị, lái Cúp qua ba đèn ven sông hoặc căn ảnh mái Bến Nhà Rồng. Va chạm làm mất một trong ba tim. Khi hết tim, xe cứu thương đưa người chơi về đầu phố trước. Món ăn có đoạn phim góc nhìn thứ nhất và nhận dấu khi xem xong hoặc chọn bỏ qua. Xe chạy được 20 giây. Mốc hồi xăng sau 60 giây được lưu theo đồng hồ thực và tiếp tục có hiệu lực sau khi đóng trang. Mỗi địa danh có một đoạn đọc về lịch sử, đặc điểm nhận diện, cùng nguồn tư liệu trong sổ.

## Pha 7 · Kiểm thử qua thao tác chơi

`npm test` kiểm quy tắc vật lý, nhặt máy, đối đầu, món ăn và các mốc xăng. Sau `npm run build`, phục vụ thư mục `dist` bằng HTTP. Các kịch bản trong `tests` nhận URL bản đóng gói có tham số `?qa`. `journey.py` dùng phím để đi trọn năm phố. `street_acceptance.py` kiểm quay lại, hai nhân vật chụp ảnh, hồi xăng sau khi đóng tab, đi hết cảnh kết, đọc sổ cũ và mở bản HTML ngoại tuyến. `browser.py`, `storage.py` và `performance.py` lần lượt kiểm trình duyệt, lỗi bộ nhớ và chi phí dựng khung. `story.py` kiểm vòng tập, cần gạt, cảnh ăn, cứu thương và mở lại buổi chiều đã lưu. Số liệu cảm ứng mô phỏng được báo riêng với trải nghiệm trên điện thoại thật.
