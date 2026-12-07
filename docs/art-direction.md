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

## Một mặt nạ cho ánh nắng và cửa kính

![Atlas Nhà thờ Đức Bà, mặt đứng đã ráp và mặt nạ vật liệu trên cùng hệ tọa độ](duc-ba-facade.webp)

Nhìn vào đầu hồi ở giữa mặt đứng. Trong atlas, nó nằm sát mép phải để khỏi chiếm khoảng trời trống giữa hai tháp. Trong mặt nạ vật liệu, nó nằm đúng chỗ trên vòm cửa. Khi đổi ánh sáng, bộ dựng lấy mẫu theo tọa độ của **mặt đứng đã ráp**. Nếu lấy theo tọa độ atlas, quầng sáng của cửa sẽ rơi sang một mảnh tường khác. [Tọa độ từng mảnh](../src/facades.json) · [Lắp mặt đứng](../src/facades.ts)

Công cụ dùng bộ lọc Sobel theo chiều dọc trên ảnh độ sáng. Hai chiều tăng và giảm sáng được ghi vào kênh đỏ và xanh lam. Kênh xanh lục đánh dấu cửa theo màu và vùng kiến trúc riêng của từng địa danh. Với Nhà thờ Đức Bà, vùng xét nằm ở phần dưới của mặt đứng. Phép co mặt nạ với ô 2 × 2 thu hẹp vùng cửa, hạn chế ánh vàng tràn lên khung gạch. Kênh alpha giữ đường viền ngoài của công trình. [Tạo mặt nạ vật liệu](../tools/cut-facades.py)

WebGL 2 đọc ảnh màu cùng mặt nạ khi vẽ. Ở đường dựng Canvas 2D, game tính chênh lệch giữa kênh đỏ và xanh lam khi tải công trình, lưu kết quả vào một lớp sáng và tạo riêng một lớp kính. Hai lớp này được dùng lại qua nhiều khung hình. Cùng một mặt đứng có thể lên đèn trên điện thoại mà không phải đọc lại từng pixel vật liệu mỗi lần camera dịch chuyển. [Bộ dựng ánh sáng](../src/light-pass.ts) · [Các lớp lưu sẵn](../src/facades.ts)

## Nối dây câu vào đúng một pixel

Trong ô sprite 112 × 112 px của Trích, điểm cuối cần trúc lần lượt ở `(90, 10)`, `(100, 10)` và `(101, 19)` trong ba tư thế số 0, 2 và 3. Mỗi lần đổi tư thế, hàm vẽ đổi điểm neo theo, tính lại vị trí từ chân nhân vật và kích thước hiển thị. Nhờ vậy khi nhân vật trong minigame được vẽ lớn hơn ngoài bờ hồ, dây vẫn chạm đầu cần. [Điểm neo trên sprite](../src/fishing-line.ts) · [Dựng bờ hồ](../src/lake.ts)

Đầu kia của dây bám vào phao. Điểm điều khiển của đường Bézier bậc hai nằm giữa hai đầu, hạ xuống theo độ chùng. Khi người chơi kéo trúng nhịp, độ căng tăng và đường dây duỗi ra. Cùng hàm đó vẽ một nét sẫm rồi phủ nét sáng mảnh hơn lên trên, giúp sợi dây đọc được cả qua mặt nước sáng lẫn bóng cây. [Chuyển động trong minigame](../src/activities.ts) · [Nét vẽ dây câu](../src/fishing-line.ts)

## Bố cục qua khung ngắm

Khung selfie có hai bố cục theo hướng màn hình. Nó dựng lại địa điểm với góc ngang có thể điều chỉnh, rồi ghép sprite chân dung. Chân dung riêng đi qua mặt nạ tách nền và bước rút gọn bảng màu trên thiết bị. Album ghi ảnh đã ghép vào IndexedDB và cho tải ảnh về máy. [Khung ngắm](../src/selfie.ts) · [Xử lý chân dung](../src/personal-portrait.ts) · [Lưu ảnh](../src/save.ts)

Khoảng trống cần được giữ ở cả hai phía của ống kính. Trên cả 20 phố, tâm góc selfie cách đầu hoặc cuối bản đồ ít nhất 88 đơn vị thế giới và cách tọa độ địa danh ít nhất 100 đơn vị. Gốc cây đang hiển thị cách tâm góc chụp ít nhất 38 đơn vị. Từng người đứng làm mẫu phải cách điểm bán đồ ăn ít nhất 43 đơn vị. Các mốc được đo trên trục ngang của phố, nên vẫn kiểm được cùng một bố cục khi thay đổi kích thước cửa sổ. [Điều kiện khoảng cách](../tests/world.test.ts) · [Dựng vị trí tương tác](../src/world.ts)

## Kiểm tra khi sửa art

Chạy bản dựng, đi vào phố từ cả hai đầu và thử dừng ở điểm tương tác. Soát chân sprite, thứ tự che khuất, khoảng hở để bấm và mép của từng lớp. Với thay đổi ở khung ảnh hoặc bờ hồ, kiểm thêm dọc, ngang và ảnh đã xuất. [Kiểm thử 20 phố](../tests/composition.py) · [Kiểm thử thao tác chụp cảm ứng](../tests/touch_selfie.py) · [Kiểm thử nhịp khung hình](../tests/frame_pacing.py)
