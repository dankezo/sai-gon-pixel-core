"""Thử vòng 0 chỉ dùng màn hình cảm ứng và kiểm tra ô lưu theo bản phát hành."""
import re
import sys
from playwright.sync_api import sync_playwright
from browser import OUT, enter_street
from street_acceptance import continue_save


def touch_lesson(browser, url):
    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    pg = context.new_page()
    pg.set_default_timeout(7500)
    pg.goto(url, wait_until="networkidle")
    def button(name):
        return pg.locator(".sg-intro").get_by_role("button", name=name, exact=True)
    button("Chơi ngay").tap()
    button("Bỏ qua").tap()
    session = context.new_cdp_session(pg)
    def hold(name):
        box = button(name).bounding_box()
        assert box, name
        session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [
            {"x": box["x"] + box["width"]/2, "y": box["y"] + box["height"]/2, "id": 1}
        ]})
    def release():
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    def hint(text):
        pg.wait_for_function("s => document.querySelector('.sg-intro-keys').textContent.includes(s)", arg=text)
    hold("Đi phải")
    hint("Nhảy tại đây")
    release()
    hold("Nhảy")
    pg.wait_for_selector('[data-lesson="photo"]')
    release()
    button("Mở máy ảnh").tap()
    button("Căn sang trái").tap()
    button("Căn sang phải").tap()
    button("Chụp thử").tap()
    assert pg.locator(".fresh-print canvas").is_visible()
    hold("Đi phải")
    hint("Lên xe ngay")
    release()
    button("Lên xe").tap()
    hint("tại biển thư")
    pg.wait_for_timeout(350)
    assert pg.locator(".sg-intro").get_attribute("data-lesson") == "ride"
    button("Xuống xe").tap()
    assert pg.locator(".sg-intro").get_attribute("data-lesson") == "letter"
    hold("Đi phải")
    button("Đã đọc thư").wait_for()
    release()
    assert not button("Bắt đầu hành trình").count()
    pg.screenshot(path=OUT/"thu-vong-tap-dien-thoai.png")
    button("Đã đọc thư").tap()
    button("Bắt đầu hành trình").tap()
    assert pg.evaluate("__sg.save.started")
    session.detach()
    context.close()


def slots(browser, url):
    pg = browser.new_page()
    continue_save(pg, url, stamps=["dinh"], hero="Trang")
    pg.keyboard.press("p")
    assert pg.get_by_role("button", name="Tiếp tục", exact=True).is_visible()
    pg.keyboard.press("p")
    assert not pg.locator("dialog[open]").count()
    pg.reload(wait_until="networkidle")
    assert pg.get_by_role("button", name="Tiếp tục hành trình").is_visible()
    pg.get_by_role("button", name="Chơi lại từ đầu").click()
    pg.get_by_role("button", name="Quay lại", exact=True).click()
    assert pg.evaluate("__sg.save.stamps") == ["dinh"]
    pg.get_by_role("button", name="Chơi lại từ đầu").click()
    pg.locator("dialog[open]").get_by_role("button", name="Chơi lại từ đầu", exact=True).click()
    enter_street(pg)
    pg.wait_for_function("__sg.save.started && !__sg.save.stamps.length && !document.querySelector('dialog[open]')")
    assert pg.evaluate("__sg.save.hero==='Trang' && __sg.world.mapId==='dinh'")
    enter_street(pg)
    slot = pg.evaluate("localStorage.getItem('sgpix.active-slot')")
    def next_release(route):
        if route.request.resource_type != "document":
            return route.continue_()
        response = route.fetch()
        html, count = re.subn(r'(<meta name="sg-build" content=")[^"]+', r'\g<1>qa-next-release', response.text())
        assert count == 1
        route.fulfill(response=response, body=html)
    pg.route("**/*", next_release)
    pg.reload(wait_until="networkidle")
    pg.get_by_role("button", name="Chơi ngay").wait_for()
    assert not pg.evaluate("__sg.save.started")
    assert pg.evaluate("key => JSON.parse(localStorage.getItem(key)).started", slot)
    assert pg.evaluate("localStorage.getItem('sgpix.active-slot')") != slot
    pg.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        touch_lesson(browser, sys.argv[1])
        print("Vòng tập, mũi tên căn ảnh, ảnh in và thư bằng cảm ứng đạt", flush=True)
        slots(browser, sys.argv[1])
        print("Tạm dừng, chơi lại và tách tiến độ hai bản đạt")
        browser.close()
