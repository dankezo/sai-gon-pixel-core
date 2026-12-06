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

Màn đầu cho chọn Dũng hoặc Trang, cách điều khiển cảm ứng và vòng tập ngay tại Lê Duẩn. Máy ảnh trên bậc ghế mở khóa chụp tự sướng. Mỗi phố có họa tiết dấu riêng. Bước qua mép phố để sang màn, đi ngược để về phố liền trước, hoặc dùng sổ chọn một phố đã ghé. Hai mươi dấu phố mở bãi cát ven hồ. Ở đó, người chơi chụp ảnh nhóm bằng máy vỏ đồng và nằm võng trước khi nhận chứng nhận.

## Pha 6 · Thử thách và tư liệu

Có thể nhờ bậc cao tránh chó, nhảy né cú lao của kẻ trộm, nhận ra món ăn qua cách người bán chuẩn bị, lái Cúp qua ba đèn ven sông hoặc căn ảnh mái Bến Nhà Rồng. Va chạm làm mất một trong ba tim. Khi hết tim, xe cứu thương đưa người chơi về đầu phố trước. Món ăn có đoạn phim góc nhìn thứ nhất và nhận dấu khi xem xong hoặc chọn bỏ qua. Xe chạy được 10 giây. Mốc hồi xăng sau 60 giây được lưu theo đồng hồ thực và tiếp tục có hiệu lực sau khi đóng trang. Mỗi địa danh có một đoạn đọc về lịch sử, đặc điểm nhận diện, cùng nguồn tư liệu trong sổ.

## Pha 7 · Kiểm thử qua thao tác chơi

`npm test` kiểm quy tắc vật lý, nhặt máy, đối đầu, món ăn và các mốc xăng. Sau `npm run build`, phục vụ thư mục `dist` bằng HTTP. Các kịch bản trong `tests` nhận URL bản đóng gói có tham số `?qa`. `journey.py` dùng phím để đi qua 20 địa điểm của năm chương. `street_acceptance.py` kiểm quay lại, hai nhân vật chụp ảnh, hồi xăng sau khi đóng tab, đi hết cảnh kết, đọc sổ cũ và mở bản HTML ngoại tuyến. `browser.py`, `storage.py` và `performance.py` lần lượt kiểm trình duyệt, lỗi bộ nhớ và chi phí dựng khung. `story.py` kiểm vòng tập, cần gạt, cảnh ăn, cứu thương và mở lại buổi chiều đã lưu. Số liệu cảm ứng mô phỏng được báo riêng với trải nghiệm trên điện thoại thật.


Để kiểm tra một thay đổi, chạy `python -X utf8 tools/kiem-thu.py giao-dien --url http://127.0.0.1:4173/?qa` trên bản đóng gói đang phục vụ. Các nhóm còn lại là `choi`, `toc-do` và `tat-ca`. Mỗi bài ghi một dòng kết quả, giữ toàn bộ nhật ký tại `evidence/kiem-thu/`. Đo tốc độ sau khi các lượt chơi khác kết thúc.

- **Đi phố** · Vào vòng tập, đổi điều khiển, đi hai chiều và mở lại từng màn đã ghé. Mỗi màn có một góc ảnh. Chạm vật tự nhặt, bưu thiếp lần đầu mở ra đọc, máy ảnh mở khóa selfie và album theo địa điểm.
- **Thử thách** · Đi bộ gặp chó và kẻ trộm, tông khi lái xe, hết ba tim được xe cứu thương đưa về điểm hồi sức. Xe chạy 10 giây và hồi trong 60 giây theo đồng hồ thực, kể cả lúc xem album hoặc đóng game.
- **Kết thúc** · Hai mươi dấu phố mở bờ hồ. Sau ảnh nhóm, chiếc võng và hai lựa chọn hội thoại, kiểm cảnh hai người về lều, ánh đèn trên vải, tiếng bạn bè, chứng nhận và ảnh sau danh đề. `shore.py` so trực tiếp các điểm ảnh trong cảnh bờ hồ, thử cả chuyển động đầy đủ và chế độ giảm chuyển động.

## Bộ thiết kế các màn địa điểm

Mỗi màn có một địa danh, hai ranh giới, vị trí hồi sức, góc chụp và biển tên. Năm chương nhóm 20 màn trong sổ. Đi khỏi mép phải hoặc trái sẽ thay toàn bộ cảnh và khởi tạo lại nhân vật đường phố. Mỗi địa điểm có hình khắc 11 × 7 pixel riêng, dùng cùng nét trên biển phố và trong sổ. Sáu điểm hẹn mới tặng dấu kỷ niệm khi mở thẻ địa danh. Sổ ghi riêng những màn đã ghé. Bờ hồ là màn thứ 21, mở khi có đủ dấu của cả 20 địa điểm.

### Nhịp nhìn từ đầu phố tới cuối phố

- Trục Lê Duẩn bắt đầu bằng mảng xanh rộng và bóng cây chuyển qua vai người đi bộ. Ghế đá chứa máy ảnh nằm trong màn Dinh. Màn Đức Bà lấy sắc đỏ gạch và khoảng sân phía trước làm tâm. Màn Bưu điện giữ lối đến đồng hồ thông thoáng. Sang Nguyễn Văn Bình, kệ sách hạ thấp đường chân trời và ông chú cầm sách chiếm một góc vỉa hè.
- Nhà hát dùng đèn đứng để dẫn mắt vào bậc thềm. Nguyễn Huệ mở khoảng đi bộ với dải vòi nước thấp. Màn 42 Nguyễn Huệ thu hẹp khung vào từng ô ban công. Bến Thành dùng hàng và giỏ gia vị ở hai đầu. Các cảnh này có lối vào và điểm chụp riêng.
- Bùi Viện mở bằng ánh hồng tím trên cầu thang quán, xen quán bia tông hổ phách. Sân khấu ở giao lộ Đề Thám lấy Crazy Buffalo làm mốc minh họa. Hai vũ công có trang phục và bộ động tác riêng. Mặt tiền, quầng đèn, khách bên bàn và người chụp ảnh nằm trên các lớp riêng. Khi nhân vật đổi vị trí, ánh tím và hồng chuyển qua người. Vòng disco 120 BPM phát trên cả phố, rõ nhất ở sân khấu, có lớp tiếng trò chuyện bên dưới.
- Màn Bitexco lấy nhịp đứng của tháp, Ba Son và Cầu Mống có nhịp cầu cùng đường dẫn hai bên. Landmark 81 giữ tầm nhìn cao, bến Bạch Đằng hạ nét ngang xuống mặt nước. Chợ Bình Tây có gánh hàng thấp. Tuệ Thành và Hào Sĩ Phường dùng đèn treo và mái ngói ở hai bên lối đi. Nhà Rồng giữ khoảng trống cho góc chụp mái. Màn Tân Định lấy tháp hồng làm tâm. Hồ Con Rùa có xe bánh tráng và người ngồi hóng mát quanh tháp.
- Nhân vật chính đi trên cùng một đường tiếp đất. Người đọc sách, người bán hàng, khách chụp ảnh, người mặc áo dài và nhóm ngồi bàn khác nhau về dáng đứng, chiều cao, vị trí tay và vật cầm. Điểm tương tác nổi lên khi tới gần. Biển tên xuất hiện ngắn ở đầu màn, nhường lại khung cảnh cho người chơi.

Nguồn tham chiếu cho phố đêm và chung cư cà phê gồm [cổng du lịch TP.HCM](https://hello.hochiminhcity.gov.vn/vi/discover/pho-tay-bui-vien), [Travelfish](https://www.travelfish.org/eatandmeet/vietnam/saigon_and_surrounds/ho_chi_minh_city/ho_chi_minh_city/eat) và [Vietnam Tourism](https://vietnam.travel/things-to-do/11-cool-cafes-try-hcmc/). Âm thanh có tác giả và giấy phép trong public/sfx/CREDITS.txt.

### Nối dãy mặt phố và hoạt cảnh cuối

Mỗi địa điểm sử dụng một dải kiến trúc ngang riêng, tách nền trong suốt. Hai cánh phố gặp nhau tại khuôn viên của địa danh, cùng một chân đế với cửa hàng và vỉa hè. Bùi Viện dùng một dãy quán liên vách, sân khấu ở giữa. Nguyễn Huệ hướng về trụ sở UBND qua quảng trường, còn chung cư 42 giữ riêng ô ban công và các quán cà phê.

Máy quay theo hai người dọc bờ cát tới cửa lều và giữ nguyên tỷ lệ khi họ bước vào. Bốn bóng người chuyền bài và nâng cốc hiện qua vải ngay trên chiếc lều của cảnh hồ. Đường may và đèn dầu vẫn hiện phía trước bóng người. Tiếng bạn bè xa dần cùng lúc bờ hồ tối đi, rồi giấy chứng nhận xuất hiện. Chạm màn hình, nhấn Space hoặc Enter để chuyển sớm. Chế độ giảm chuyển động dùng một tư thế tĩnh.

## Vòng tập, sổ đóng dấu và cuộc hẹn với Trích

Vòng 0 bắt đầu bằng lời tiếp viên, máy bay hạ thấp, nhân vật bung dù rồi đáp xuống một đoạn đường tập. Các biển hướng dẫn nằm cạnh chỗ di chuyển, ghế nhặt máy và xe Cúp. Người chơi có thể bỏ qua đoạn bay hoặc vào thẳng phố từ màn đầu.

Phong thư nổi đánh dấu nơi lấy dấu. Ánh vàng chỉ phủ lên phần có hình của công trình. Góc selfie được chọn trên mặt đường riêng, cách xa quầy, mép đường và chướng ngại. Sổ đóng dấu có năm trang, mở từng con dấu để xem ảnh chụp thật, tác giả, giấy phép và tư liệu. Thể lực giảm khi giữ Shift và di chuyển. Q hoặc nút trên HUD đưa người chơi xuống xe.

Cuộc hẹn bắt đầu khi người chơi chạy tới chỗ Trích. Đèn ở hai chân dung theo lượt người nói. Đoạn trao đổi sau khi ngủ võng có câu đáp của nhân vật chính, câu hỏi của Trích và hai lựa chọn. Cảnh ngoài lều dành thời gian cho tiếng bạn bè trước khi tối dần. Sau khi hoàn thành, trở lại hồ sẽ có cảnh chiều. Người chơi đến võng, chạm mũi tên vàng để ngủ đến tối. Nhạc gốc cho đoạn hồ là “Gió ngang bờ cát”. Nguồn mẫu đàn ghi trong danh đề.

## Chuyển động và khả năng đọc màn hình

Sáu người bạn dùng 24 tư thế vẽ riêng, bốn khung cho mỗi người. Bản chỉ dẫn mỹ thuật cho `public/art/lake-company.webp` yêu cầu một nữ ngồi xích đu gảy đàn, ba nữ và một nam chia bài trên chiếu, Trích thả câu rồi kéo cần. Mỗi hàng giữ cùng trang phục, nguồn sáng xế chiều, tỷ lệ cơ thể và điểm tựa. Nhịp chia bài, gảy đàn và giật cần chạy độc lập. Sóng chỉ lấy mẫu phần nước, mây dịch sau hàng dừa. Album giữ bức ảnh nhóm ở độ phân giải riêng.

Bản chỉ dẫn cho `public/art/tree-grove.webp` gồm bằng lăng tím, dừa, bàng tán ngang và phượng đỏ, bốn gốc độc lập trên nền trong suốt. Thân cây được tính vào khoảng trống khi đặt máy ảnh. Khách chụp hình và người chơi nằm ở lớp phía trước. Checkpoint là một cờ nhỏ, chỉ hiện tên lúc xe cứu thương trả khách.

Vòng tập cho người chơi tự thử từng hành động và chỉ xác nhận hoàn tất sau khi đọc thư. Cách dạy bằng hành động tham khảo [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/include-interactive-tutorials/). Mỗi phiên bản phát hành có ô lưu riêng. Tạm dừng bằng P để chơi lại từ đầu hoặc trở về đúng lượt hiện tại.

## Gặp người trước khi nhận việc

Năm cuộc gặp có tên người và địa điểm. Bà Sáu nghe lục lạc trong hiên Đường Sách, chú Tư đứng cạnh thùng rác ở Bình Tây, Vy rủ khách lên sàn Bùi Viện. Ở hồ, Mi ngồi chơi đàn bên xích đu, Trích giữ cần ở cầu gỗ. Mỗi người mở lời, Dũng hoặc Trang đáp lại rồi người chơi chọn nhận việc, hỏi thêm hoặc hẹn quay lại. Chỉ bật đồng hồ của trò nhịp điệu sau khi nhận lời. Giữ giỏ cá khi người chơi về giữa buổi.

Chỉ dẫn vẽ cho loạt `scene-*.webp` gồm hiên nhà dưới giàn hoa giấy, tường vàng ở chợ, sàn nhảy phản sáng, cần đàn và cầu câu xế chiều. Phông tách riêng khỏi tờ nhân vật và đạo cụ nền trong. Tai mèo ló khỏi vật che, thùng xoay quanh chân bánh, vũ công đổi tư thế, dây đàn rung dần tắt, phao dập dềnh và cá bật khỏi mặt nước. Nốt nhạc và âm phát dùng cùng [đồng hồ Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/currentTime). Trò câu tăng dần số lần kéo và thu nhỏ dải xanh, chậm tay vẫn giữ được lực đã tích.

Kiểm thử bằng `python tools/kiem-thu.py nhiem-vu --url <URL>?qa`. Kịch bản đọc nốt và kim từ điểm ảnh đang hiển thị, gửi phím hoặc chạm vào nút như người chơi. Cả hai cách chơi đều đi qua đối thoại.
