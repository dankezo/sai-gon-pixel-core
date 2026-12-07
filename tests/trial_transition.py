"""Đi hết sân tập bằng phím hoặc một lần giữ nút cảm ứng, kể cả khi mạng chậm."""
import sys
from time import monotonic
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4212/?qa"


def arrive(page, stick=False):
    page.goto(URL, wait_until="domcontentloaded")
    page.locator("#scene-load").wait_for(state="hidden")
    if stick:
        page.get_by_role("button", name="Cần gạt", exact=True).click()
    page.get_by_role("button", name="Chơi ngay", exact=True).click()
    page.get_by_role("button", name="Bỏ qua", exact=True).click()
    page.locator('[data-mode="practice"]').wait_for()


def street(page):
    page.wait_for_function("document.querySelector('#stage').dataset.ready === 'dinh'")
    page.locator("#scene-load").wait_for(state="hidden")
    assert page.locator(".sg-intro").count() == 0


def stopped(page):
    page.wait_for_timeout(220)
    x = page.evaluate("__sg.world.x")
    page.wait_for_timeout(240)
    assert abs(page.evaluate("__sg.world.x") - x) < 1


def uninterrupted(browser, touch, stick=False):
    page = browser.new_page(viewport={"width":844,"height":390}, has_touch=touch, is_mobile=touch)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    arrive(page, stick)
    if touch:
        cdp = page.context.new_cdp_session(page)
        control = ".sg-intro-stick" if stick else '.sg-intro-pad [aria-label="Đi phải"]'
        rect = page.locator(control).bounding_box()
        def drag(kind, fraction):
            point = {"x": rect["x"] + rect["width"] * fraction,
                     "y": rect["y"] + rect["height"] / 2}
            cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [point]})
        drag("touchStart", .8 if stick else .5)
    else:
        page.keyboard.down("ArrowRight")
    street(page)
    x = page.evaluate("__sg.world.x")
    page.wait_for_timeout(350)
    assert page.evaluate("__sg.world.x") > x + 18, "Lệnh đi bị mất ở cổng"
    if stick:
        drag("touchMove", .18)
        x = page.evaluate("__sg.world.x")
        page.wait_for_timeout(450)
        assert page.evaluate("__sg.world.x") < x - 10, "Cần gạt không đổi hướng sau khi sang phố"
    if touch:
        cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
    else:
        page.keyboard.up("ArrowRight")
    stopped(page)
    assert not errors, errors
    page.close()


def slow_connection(browser, retry):
    page = browser.new_page(reduced_motion="reduce" if retry else "no-preference")
    requests = []
    def request_at(index):
        deadline = monotonic() + 8
        while len(requests) <= index and monotonic() < deadline:
            page.wait_for_timeout(40)
        assert len(requests) > index, f"Thiếu lượt tải thứ {index + 1}"
        return requests[index]
    page.route("**/art/scene-helpers.webp*", lambda route: requests.append(route))
    arrive(page)
    assert len(requests) == 1, "Hình nhân vật chưa được tải trước trong sân tập"
    page.keyboard.down("ArrowRight")
    page.locator(".sg-intro.departing").wait_for(state="attached")
    page.keyboard.up("ArrowRight")
    page.wait_for_timeout(700)
    assert page.locator("#scene-load.trial-curtain canvas").is_hidden()
    assert page.locator("#scene-load .load-note").is_visible()
    assert page.locator(".sg-intro").count() == 1
    if retry:
        for attempt in range(4):
            request_at(attempt).fulfill(status=503, body="Unavailable")
        page.get_by_role("button",name="Thử lại").click(timeout=8000)
    request_at(4 if retry else 0).continue_()
    street(page)
    stopped(page)
    assert page.evaluate("__sg.world.x") == 116
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        with pw.chromium.launch() as browser:
            uninterrupted(browser,False)
            uninterrupted(browser,True)
            uninterrupted(browser,True,stick=True)
            slow_connection(browser,False)
            slow_connection(browser,True)
        with pw.webkit.launch() as browser:
            uninterrupted(browser,False)
    print("Đạt kiểm tra giữ/thả ở cổng, tải chậm, thử lại và giảm chuyển động.")
