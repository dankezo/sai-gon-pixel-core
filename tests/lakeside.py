"""Chơi đoạn kết qua giao diện. Dùng chung với bài kiểm thử đi bộ toàn tuyến."""
def play_lake(page, out=None):
    page.wait_for_function("document.querySelector('.lake-stage')?.dataset.step==='welcome'",timeout=12000)
    assert page.locator(".lake-caption h2").inner_text()=="Trích"
    page.get_by_role("button",name="Tiếp",exact=True).click()
    assert page.locator(".lake-duet").get_attribute("data-speaker")=="hero"
    page.get_by_role("button",name="Ra bờ cát",exact=True).click()
    from activities import start, rhythm, fish
    for name, key in [("Bốn dây chiều hồ","guitar"),("Câu cá với Trích","fish")]:
        if key not in page.evaluate("__sg.save.jobs"):
            page.get_by_role("button",name=name,exact=True).click()
            start(page)
            if key=="guitar":rhythm(page,True)
            else:fish(page)
    reach_photo_group(page)
    if out: page.screenshot(path=out/"ho-anh-nhom.png")
    page.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).click()
    page.get_by_role("button",name="Cất ảnh",exact=True).click()
    page.get_by_role("button",name="Đi tới võng",exact=True).click()
    page.get_by_role("button",name="Ngủ võng",exact=True).wait_for(timeout=12000)
    page.wait_for_timeout(350)
    assert page.locator(".lake-stage").get_attribute("data-step")=="hammock"
    page.keyboard.press("e")
    page.locator('.lake-stage[data-step="night"]').wait_for(timeout=12000)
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
    assert page.locator(".lake-caption p").inner_text().startswith("Bạn ")
    page.get_by_role("button",name="Lật mặt sau",exact=True).click()
    page.get_by_role("button",name="Xem đoạn sau danh đề",exact=True).click()
    assert page.locator(".lake-caption h2").inner_text()=="Lời cảm ơn"
    assert page.get_by_role("link",name="Thăm Hà Nội",exact=False).is_visible()
    assert page.get_by_role("link",name="Tác giả").get_attribute("href") == "https://dannyphan.me/"
    page.get_by_role("button",name="Trở về phố",exact=True).click()
    assert not page.locator(".lake-stage").count()
    assert page.get_by_role("dialog",name="Bản đồ hành trình").is_visible()
    page.keyboard.press("Escape")

def reach_hammock(page):
    page.locator("#scene-load").wait_for(state="hidden")
    page.keyboard.down("ArrowRight")
    try:
        page.get_by_role("button",name="Xem buổi tối").wait_for(timeout=15000)
    finally:
        page.keyboard.up("ArrowRight")

def reach_photo_group(page):
    page.get_by_role("button",name="Đi tới máy ảnh",exact=True).click()
    page.wait_for_selector('.lake-stage[data-step="group"]')
    assert page.evaluate("__sg.save.lakeFilm===1")
    assert not page.get_by_role("button",name="Chụp ảnh cả nhóm").is_visible()
    page.get_by_role("button",name="Đến chiếu bài",exact=True).click()
    ready=page.get_by_role("button",name="Căn ảnh cả nhóm",exact=True)
    ready.wait_for(timeout=10000)
    page.wait_for_timeout(180)
    assert page.locator(".lake-stage").get_attribute("data-step")=="group"
    ready.click()
    page.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).wait_for()
