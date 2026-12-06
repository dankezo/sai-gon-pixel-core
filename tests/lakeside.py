"""Chơi đoạn kết qua giao diện. Dùng chung với bài kiểm thử đi bộ toàn tuyến."""
def play_lake(page, out=None):
    page.wait_for_function("document.querySelector('.lake-stage')?.dataset.step==='welcome'",timeout=12000)
    assert page.locator(".lake-caption h2").inner_text()=="Trích"
    page.get_by_role("button",name="Tiếp",exact=True).click()
    assert page.locator(".lake-duet").get_attribute("data-speaker")=="hero"
    page.get_by_role("button",name="Ra bờ cát",exact=True).click()
    page.get_by_role("button",name="Đi tới máy ảnh",exact=True).click()
    page.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).wait_for(timeout=12000)
    if out: page.screenshot(path=out/"ho-anh-nhom.png")
    page.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).click()
    page.get_by_role("button",name="Đi tới võng",exact=True).click()
    page.get_by_role("button",name="Mở mắt",exact=True).click(timeout=12000)
    assert "Ngày hôm nay rất vui đó." in page.locator(".lake-caption p").inner_text()
    page.keyboard.press("Space")
    assert page.locator(".lake-duet").get_attribute("data-speaker")=="hero"
    page.keyboard.press("Enter")
    assert "Bạn thấy thế nào về Sài Gòn?" in page.locator(".lake-caption p").inner_text()
    page.get_by_role("button",name="Cũng được đấy chứ...",exact=True).click()
    page.keyboard.press("Enter")
    assert "mai còn ra sân bay" in page.locator(".lake-caption p").inner_text()
    if out: page.screenshot(path=out/"ho-troi-toi.png")
    page.get_by_role("button",name="Vào lều",exact=True).click()
    page.wait_for_function("document.querySelector('.lake-stage').dataset.step==='tent'",timeout=10000)
    page.wait_for_timeout(850)
    if out: page.screenshot(path=out/"leu-dem.png")
    page.wait_for_function("document.querySelector('.lake-stage').dataset.step==='certificate'",timeout=12000)
    assert page.locator(".lake-stage").get_attribute("data-step")=="certificate"
    page.get_by_role("button",name="Lật mặt sau",exact=True).click()
    page.get_by_role("button",name="Xem đoạn sau danh đề",exact=True).click()
    page.get_by_role("button",name="Trở về phố",exact=True).click()
