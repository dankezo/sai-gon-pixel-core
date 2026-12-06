import { drawScene, loadScene } from "./art";
import { World, type Spot } from "./world";
export const sources: Record<string, string> = {
  "secret-3-0": "https://maparchive.vn/catalog/do-thanh-sai-gon",
  duongsach:
    "https://svhtt.hochiminhcity.gov.vn/tin-chi-tiet/-/chi-tiet/%C4%91uong-sach-tphcm-them-mot-%C4%91ia-chi-cho-cac-hoat-%C4%91ong-van-hoa-17936-2010.html",
  buivien: "https://hello.hochiminhcity.gov.vn/vi/discover/pho-tay-bui-vien",
  bachdang: "https://hello.hochiminhcity.gov.vn/vi/discover/ben-bach-dang",
  haosiphuong:
    "https://vnexpress.net/con-hem-tram-tuoi-dam-chat-hong-kong-giua-trung-tam-sai-gon-3670291.html",
  hoconrua:
    "https://tuoitre.vn/pho-di-bo-ho-con-rua-se-nhu-the-nao-20201129213041534.htm",
  caphe42: "https://vietnam.travel/things-to-do/11-cool-cafes-try-hcmc/",
  dinh: "https://dinhdoclap.gov.vn/kien-truc-dinh-doc-lap/",
  ducba:
    "https://tgpsaigon.net/bai-viet/vuong-cung-thanh-duong-duc-ba-sai-gon-37259",
  buudien:
    "https://vnpost.vn/vi/bai-viet/buu-dien-trung-tam-thanh-pho-ho-chi-minh-mot-diem-den-hap-dan",
  nhahat:
    "https://tphcm.chinhphu.vn/cuoc-hen-dau-tien-voi-tphcm-an-toi-trong-hem-hoa-anh-tuc-xem-xiec-o-nha-hat-thanh-pho-101220226181130409.htm",
  nguyenhue: "https://visit.pencil.vn/vi/dia-diem/1450-pho-di-bo-nguyen-hue",
  benthanh: "https://hochiminh.nssc.gov.vn/cho-ben-thanh/",
  bitexco:
    "https://bitexco.com.vn/san-do-truc-thang-o-do-cao-gan-200m-va-ky-tich-xay-dung-cua-viet-nam/",
  bason: "https://hello.hochiminhcity.gov.vn/vi/discover/cau-ba-son",
  landmark81: "https://www.arup.com/en-us/projects/landmark-81-tower/",
  binhtay: "https://dt.gov.vn/data/cho-binh-tay",
  thienhau: "https://dt.gov.vn/data/chua-ba-thien-hau-hoi-quan-tue-thanh",
  nharong:
    "https://baotanghochiminh.vn/bao-tang-ho-chi-minh-chi-nhanh-thanh-pho-ho-chi-minh.htm",
  caumong: "https://dt.gov.vn/data/cau-mong",
  tandinh: "https://tgpsaigon.net/bai-viet/giao-xu-tan-dinh-xua-va-nay-43269",
};
export const history: Record<string, string> = {
  dinh: "Dinh do Ngô Viết Thụ thiết kế, khởi công năm 1962 và khánh thành năm 1966. Nhìn lên tầng hai: những thanh đá hình đốt trúc gợi cửa bàn khoa ở Huế. Chúng lọc nắng trước khi ánh sáng vào hành lang.",
  ducba:
    "Khánh thành năm 1880, nhà thờ chính tòa là nơi quy tụ giáo dân Sài Gòn. Hai tháp chuông ở mặt trước và sắc gạch đỏ giúp người đi bộ nhận ra công trình từ bên kia quảng trường.",
  buudien:
    "Cổng vòm lớn dẫn vào nơi thư từ được nhận và chuyển đi khắp nơi. Bưu điện được xây từ 1886 đến 1891. Hai năm ấy cũng xuất hiện trên mặt tiền, ngay dưới chiếc đồng hồ mà bạn nhìn thấy từ công trường.",
  nhahat:
    "Nhà hát mở cửa ngày 1 tháng 1 năm 1900. Mặt tiền được phục chế năm 1998, dịp thành phố kỷ niệm 300 năm. Qua những bậc đá và vòm cửa này, khán giả ngày nay vẫn vào xem các buổi biểu diễn.",
  nguyenhue:
    "Thử nhìn thẳng theo lòng phố ra sông. Trục đường rộng này từng là một con kênh, được lấp năm 1887 để nối hai đường ven bờ thành đại lộ Charner. Hướng đi bộ hôm nay vẫn gợi lối nước xưa.",
  benthanh:
    "Chợ mới mở năm 1914 trên khu vực ao Bồ Rệt. Đồng hồ trên tháp cửa Nam cho khách đi chợ một điểm hẹn dễ tìm. Hơn một thế kỷ sau, dáng tháp vẫn là một hình ảnh quen thuộc của thành phố.",
  bitexco:
    "Tòa tháp khánh thành năm 2010. Kiến trúc sư Carlos Zapata lấy dáng búp sen cho thân nhà. Sân trực thăng nhô hẳn ra khỏi lớp kính, nên từ bờ sông bạn có thể nhận ra tháp chỉ bằng bóng hình.",
  bason:
    "Cầu mở cho xe qua năm 2022 với tên Thủ Thiêm 2, sau đó mang tên Ba Son. Dây văng xòe từ trụ tháp xuống mặt cầu giữa trung tâm cũ và Thủ Thiêm, đưa hai bờ gần nhau bằng một lối đi mới.",
  landmark81:
    "Nhóm kỹ sư Arup mô tả các khối tháp như những thân tre bó lại. Nhìn từ bờ sông, các khối kết thúc ở từng độ cao khác nhau. Hình ảnh vật liệu quen thuộc của nông thôn đã đi vào thiết kế một công trình cao tầng.",
  binhtay:
    "Quách Đàm góp kinh phí xây chợ để đáp ứng nhu cầu buôn bán ở Chợ Lớn. Dưới những mái ngói là các dãy sạp bán sỉ. Từ đầu mối này, hàng hóa được phân đi nhiều tỉnh thành.",
  thienhau:
    "Hội quán là nơi cộng đồng người Hoa gốc Quảng Châu thờ Thiên Hậu. Hãy nhìn kỹ các cụm tượng gốm trên mái: những tác phẩm do hai lò Bửu Nguyên và Đồng Hòa làm năm 1908 lưu lại dấu tay của thợ gốm xưa.",
  nharong:
    "Từ khu bến cảng này, ngày 5 tháng 6 năm 1911, Nguyễn Tất Thành lên tàu rời Việt Nam. Ngôi nhà có đôi rồng trên nóc nay là Bảo tàng Hồ Chí Minh, chi nhánh Thành phố Hồ Chí Minh.",
  caumong:
    "Cầu thép được xây dựng vào cuối thế kỷ XIX cho hãng vận tải biển Messageries Maritimes. Nhịp vòm qua kênh Bến Nghé còn lưu dấu thời giao thương đường thủy giữa hai bờ.",
  tandinh:
    "Nhà thờ khánh thành ngày 16 tháng 12 năm 1876. Từ ngoài phố có thể nhận ra tháp chuông hồng; bên trong tháp có năm quả chuông. Tiếng chuông gắn nhịp sinh hoạt của giáo xứ với khu phố chung quanh.",
};
export function cardPicture(ch: number, s: Spot) {
  const c = document.createElement("canvas");
  c.className = "card-picture";
  c.setAttribute("aria-label", "Minh họa " + s.name);
  c.width = 320;
  c.height = 166;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const world = new World(ch, "Dũng");
  const cam = s.x - 160;
  const spots = world.spots.filter(
    (p) => p.kind === "stamp" || p.kind === "bonus",
  );
  const site = spots.reduce((a, b) =>
    Math.abs(a.x - s.x) < Math.abs(b.x - s.x) ? a : b,
  );
  const id = s.kind === "stamp" || s.kind === "bonus" ? s.id : site.id;
  function paint() {
    drawScene(g, 320, 166, site.x - 160, 149, ch, 2, [site]);
    if (s.kind === "food" || s.kind === "secret")
      world.draw(g, 320, 166, cam, 149, 2);
  }
  void loadScene(id)
    .then(paint)
    .catch(() => {
      g.fillStyle = "#e5d8b9";
      g.fillRect(0, 0, 320, 166);
    });
  return c;
}
export function sourceLink(id: string) {
  const a = document.createElement("a");
  a.href = sources[id];
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = "Tư liệu địa danh ↗";
  a.className = "source";
  return a;
}
