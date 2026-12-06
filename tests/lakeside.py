"""Chơi đoạn kết qua giao diện. Dùng chung với bài kiểm thử đi bộ toàn tuyến."""
def play_lake(page, out=None):
    page.get_by_role("button",name="Ra bờ cát",exact=True).click()
    page.get_by_role("button",name="Đi tới máy ảnh",exact=True).click()
    page.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).wait_for(timeout=12000)
    if out: page.screenshot(path=out/"ho-anh-nhom.png")
    page.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).click()
    page.get_by_role("button",name="Đi tới võng",exact=True).click()
    page.get_by_role("button",name="Mở mắt",exact=True).click(timeout=12000)
    page.get_by_role("button",name="Nghe bạn nói",exact=True).click()
    assert "Ngày hôm nay rất vui đó." in page.locator(".lake-caption p").inner_text()
    page.wait_for_timeout(1200)
    if out: page.screenshot(path=out/"ho-troi-toi.png")
    page.get_by_role("button",name="Cùng về",exact=True).click()
    assert page.locator(".lake-stage").get_attribute("data-step")=="certificate"
    page.get_by_role("button",name="Lật mặt sau",exact=True).click()
    page.get_by_role("button",name="Xem đoạn sau danh đề",exact=True).click()
    page.get_by_role("button",name="Trở về phố",exact=True).click()
