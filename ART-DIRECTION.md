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

## Pha 3 · Dựng cảnh trong engine

16 tranh WebP gồm 14 địa danh và 2 cảnh hẻm nối tuyến. Tranh do ImageGen tạo theo bố cục từng địa danh, sau đó cắt và tối ưu cho trình duyệt. Đây là minh họa cách điệu. Ảnh tư liệu kiến trúc đã dùng làm tham khảo được liên kết trong sổ dấu.

Các tranh đặt ở những tọa độ dọc tuyến. Tải cảnh kế khi tới gần ranh giới, dịch khung tranh theo camera và hòa chuyển trong quãng ngắn. Nhân vật, sạp hàng, xe, vật phẩm và va chạm vẫn được vẽ theo bước mô phỏng. Bóng đổ lấy từ chính lớp vật thể đang chuyển động, sau đó chiếu xuống mặt đường. Sắc độ lớp vật thể đổi theo chương. Hạt sáng và đốm phản chiếu có thể tắt qua thiết lập giảm chuyển động.

## Pha 4 · Vào chơi và lưu tiến độ

URL mở thẳng vào chương đang lưu, người mới xuất hiện ở Lê Duẩn. Canvas phủ diện tích hiển thị, thay tỉ lệ camera khi xoay máy. HUD ở hai góc dành cho vị trí, số dấu, album và tạm dừng. Đổi nhân vật trong menu rồi quay về đúng vị trí. Âm thanh bắt đầu sau tương tác đầu tiên. Nút toàn màn hình của trình duyệt xuất hiện trong menu khi thiết bị hỗ trợ.

## Pha 5 · Nghiệm thu

Kiểm tra canvas từ tọa độ (0, 0) tới hết chiều rộng và chiều cao tại mỗi kích thước. Ngay sau tải trang, phím hướng và cú nhảy đầu phải hoạt động khi dialog đang đóng. Chạy kiểm thử xuyên 5 chương, ảnh sau tải lại, hành vi khi thiếu bộ nhớ và cảm ứng hai ngón. Kiểm tra khung ngang, dọc, bản HTML ngoại tuyến và bản công khai sau phát hành. Đánh giá trên máy thật và cảm nhận nghệ thuật của người chơi được ghi riêng với số đo trình duyệt.
