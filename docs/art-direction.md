[Về README](../README.md)

# Dựng hình Sài Gòn Pixel Core

## Từ tranh nguồn đến sân khấu phố

Một cảnh phố có các lớp ở nhiều độ sâu. Mây và đường chân trời dịch chậm, kiến trúc bám theo phố, còn tán cây tiền cảnh có thể lướt qua trước nhân vật. Các lớp này phải gặp nhau ở cùng đường chân vỉa hè. Lệch đường chân hoặc đặt cây sai lớp sẽ khiến gốc cây nổi và che mất cửa hàng hay điểm chụp.

| Thành phần | Cách dựng |
| --- | --- |
| Tán cây và viền cảnh | Đường viền được đánh dấu theo hình. GrabCut tinh chỉnh theo màu ảnh, sau đó lớp trong suốt được cắt tới biên có hình. Vị trí từng lớp nằm trong [scene-planes.json](../src/scene-planes.json). [Mã tách lớp](../tools/scene-layers.py) |
| Mặt tiền và vật liệu | Script xuất atlas và ảnh vật liệu riêng. Dinh Độc Lập có cả phần cờ riêng. Bộ dựng ghép atlas theo tọa độ trong bản kê, rồi dùng các kênh màu của mặt nạ để phân biệt độ sáng, bóng và khu vực cửa kính. [Bản kê](../src/facades.json) · [Ghép mặt tiền](../src/facades.ts) |
| Dãy nhà liền kề | Lớp phố giữ nguyên chân tường. Phần mái và ngọn cây chạm đường cắt phía trên được nối tiếp để tránh đường ngang lộ ra giữa trời. Mái cạnh chung cư 42 dùng một bảng màu ngói riêng cho cảnh chạng vạng. [Nối dãy nhà](../src/streetwall.ts) |
| Người và vật cản | Sprite, bóng đổ và biển tương tác dùng vị trí trong màn chơi. Những điểm quan trọng như góc selfie, ghế và lối ra được kiểm tra khoảng hở riêng. [Thế giới và va chạm](../src/world.ts) · [Luồng dựng khung hình](../src/main.ts) |

| Atlas mặt tiền Dinh Độc Lập | Mặt nạ vật liệu |
| --- | --- |
| <img src="../public/art/facade-dinh.webp" width="360" alt="Các mảnh mặt tiền Dinh Độc Lập trong atlas"> | <img src="../public/art/facade-dinh-material.webp" width="360" alt="Mặt nạ vật liệu của Dinh Độc Lập"> |

## Ánh sáng và chuyển động

Bộ dựng phố ghép lớp bằng Canvas 2D. Khi dùng WebGL 2, shader đọc hình và mặt nạ để đổi sắc độ bóng, bắt sáng mép và làm cửa kính sáng lên khi trời tối. Bản cảm ứng dùng đường dựng Canvas. [Bộ dựng ánh sáng](../src/light-pass.ts) · [Bóng cây](../src/canopy.ts)

Ở bờ hồ, các chu kỳ gảy đàn, kéo cần và chơi bài được chuẩn bị sẵn. Công cụ xuất 16 khung hình cho mỗi hàng, với chuyển động tập trung vào các vùng quanh khớp. Khi game chạy, các nhân vật được ghép vào cảnh và chọn khung hình theo nhịp riêng. Mặt nước và khoảng trời giữa tán dừa có mặt nạ riêng để đổi từ chiều sang đêm mà vẫn giữ bờ cát, võng và cầu gỗ. [Xuất khung hình](../tools/bake-lake-gestures.py) · [Dựng bờ hồ](../src/lake.ts) · [Mặt nạ trời và nước](../src/lake-weather.ts)

![Ảnh nhóm bên hồ, ví dụ về phối cảnh, màu hoàng hôn và cách đặt nhân vật](trailer.webp)

## Bố cục qua khung ngắm

Khung selfie có hai bố cục theo hướng màn hình. Nó dựng lại địa điểm với góc ngang có thể điều chỉnh, rồi ghép sprite chân dung. Chân dung riêng đi qua mặt nạ tách nền và bước rút gọn bảng màu trên thiết bị. Album ghi ảnh đã ghép vào IndexedDB và cho tải ảnh về máy. [Khung ngắm](../src/selfie.ts) · [Xử lý chân dung](../src/personal-portrait.ts) · [Lưu ảnh](../src/save.ts)

## Kiểm tra khi sửa art

Chạy bản dựng, đi vào phố từ cả hai đầu và thử dừng ở điểm tương tác. Soát chân sprite, thứ tự che khuất, khoảng hở để bấm và mép của từng lớp. Với thay đổi ở khung ảnh hoặc bờ hồ, kiểm thêm dọc, ngang và ảnh đã xuất. [Kiểm thử 20 phố](../tests/composition.py) · [Kiểm thử thao tác chụp cảm ứng](../tests/touch_selfie.py) · [Kiểm thử nhịp khung hình](../tests/frame_pacing.py)
