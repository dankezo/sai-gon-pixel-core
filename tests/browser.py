"""Kiểm tra bản production đang phục vụ bằng Python Playwright.

python tests/browser.py http://127.0.0.1:4173/
"""

import json
import math
import sys
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/?qa"
OUT = Path(__file__).resolve().parents[1] / "evidence"
OUT.mkdir(exist_ok=True)


def wait_for_scene(page):
    page.locator("#scene-load").wait_for(state="hidden",timeout=20000)

def enter_street(page):
    wait_for_scene(page)
    panel = page.locator(".sg-intro-landing")
    if panel.is_visible():
        resume = panel.get_by_role("button", name="Tiếp tục hành trình", exact=True)
        if resume.is_visible():
            resume.click()
            wait_for_scene(page)
            return
        panel.get_by_role("button", name="Chơi ngay", exact=True).click()
    intro = page.locator(".sg-intro")
    if not intro.count():
        return
    page.get_by_role("button", name="Bỏ qua", exact=True).click()
    page.wait_for_selector('[data-mode="practice"]')
    page.keyboard.down("ArrowRight")
    page.wait_for_selector('[data-lesson="camera"]')
    page.wait_for_function("document.querySelector('.sg-intro-keys').textContent.includes('Nhảy tại đây')",polling="raf")
    page.keyboard.up("ArrowRight")
    page.keyboard.down("Space")
    page.wait_for_selector('[data-lesson="photo"]',timeout=3000)
    page.keyboard.up("ArrowRight");page.keyboard.up("Space")
    page.get_by_role("button",name="Mở máy ảnh",exact=True).click()
    page.get_by_role("button",name="Chụp thử",exact=True).click()
    page.keyboard.down("ArrowRight")
    page.wait_for_function("document.querySelector('.sg-intro-keys').textContent.includes('Lên xe ngay')",timeout=7000)
    page.keyboard.press("e")
    page.wait_for_function("document.querySelector('.sg-intro-keys').textContent.includes('tại biển thư')",timeout=4000)
    assert intro.get_attribute("data-lesson")=="ride"
    page.keyboard.press("q")
    page.wait_for_selector('[data-lesson="read"]',timeout=4000)
    assert not page.get_by_role("button",name="Bắt đầu hành trình").count()
    page.get_by_role("button",name="Đã đọc thư").click()
    page.wait_for_selector('[data-lesson="done"]',timeout=2000)
    page.keyboard.up("ArrowRight")
    page.get_by_role("button",name="Bắt đầu hành trình").click()
    wait_for_scene(page)


def dimensions(page):
    return page.evaluate("""() => ({
        viewport: innerWidth,
        width: document.documentElement.scrollWidth,
        buttons: [...document.querySelectorAll("button")].map(b => {
            const r = b.getBoundingClientRect();
            return {name:b.getAttribute("aria-label") || b.textContent.trim(),
                    width:Math.round(r.width), height:Math.round(r.height)};
        }).filter(b=>b.width && b.height)
    })""")


def observations(page):
    return page.evaluate("""() => ({
        x:window.__sg.world.x, y:window.__sg.world.y,
        chapter:window.__sg.world.chapter, save:window.__sg.save
    })""")


def native_frame(page, name):
    encoded = page.locator("#game").evaluate(
        "c => c.toDataURL('image/png').split(',')[1]"
    )
    (OUT/f"{name}.png").write_bytes(base64.b64decode(encoded))


def touch_jump(page, context):
    controls = [page.locator(f'[data-key="{key}"]') for key in ("right", "jump")]
    controls[1].scroll_into_view_if_needed()
    points = []
    for index, control in enumerate(controls):
        rect = control.bounding_box()
        assert rect and min(rect["width"], rect["height"]) >= 44, "Nút cảm ứng dưới 44 px"
        points.append({"id": index + 1, "x": rect["x"] + rect["width"]/2,
                       "y": rect["y"] + rect["height"]/2})
    session = context.new_cdp_session(page)
    before = observations(page)
    session.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":points[:1]})
    page.wait_for_timeout(110)
    session.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":points})
    page.wait_for_timeout(150)
    after = observations(page)
    session.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
    session.detach()
    assert after["x"] > before["x"] and after["y"] < before["y"], "Thao tác giữ hướng và nhảy đồng thời thất bại"
    return {"deltaX":round(after["x"]-before["x"], 2), "deltaY":round(after["y"]-before["y"], 2)}


def run_case(engine, width, height, dpr, touch):
    browser = engine.launch()
    context = browser.new_context(viewport={"width":width, "height":height},
                                  device_scale_factor=dpr, has_touch=touch)
    page = context.new_page()
    page.set_default_timeout(5000)
    key = f"{engine.name}-{width}-{dpr}x"
    result = {"browser":browser.version, "errors":[], "failedRequests":[]}
    page.on("pageerror", lambda error: result["errors"].append(str(error)))
    page.on("console", lambda msg: result["errors"].append(msg.text) if msg.type == "error" else None)
    page.on("requestfailed", lambda request: result["failedRequests"].append(request.url))
    try:
        response = page.goto(URL, wait_until="networkidle")
        assert response.ok
        result["title"] = page.title()
        result["titleLayout"] = dimensions(page)
        if width in (390,1440) and engine.name == "chromium":
            page.screenshot(path=OUT/f"{key}-title.png")
        enter_street(page)
        page.wait_for_function("window.__sg?.world && !document.querySelector(\'dialog\').open")
        page.wait_for_timeout(350)
        result["gameLayout"] = dimensions(page)
        assert not page.locator("dialog").evaluate("el=>el.open")
        rect=page.locator("#game").bounding_box()
        assert rect == {"x":0,"y":0,"width":width,"height":height}, rect
        assert result["gameLayout"]["width"] <= width, "Tràn ngang"
        before = observations(page)
        page.keyboard.down("ArrowRight")
        page.wait_for_timeout(220)
        page.keyboard.down("Space")
        page.wait_for_timeout(140)
        after = observations(page)
        page.keyboard.up("Space")
        page.keyboard.up("ArrowRight")
        assert after["x"] > before["x"] and after["y"] < before["y"], "Di chuyển hoặc nhảy không phản hồi"
        if engine.name == "chromium" and width in (1440,390):
            page.screenshot(path=OUT/f"{key}-play.png")
            native_frame(page, f"{key}-native")
        if engine.name == "chromium" and touch:
            page.wait_for_timeout(650)
            result["touchJump"] = touch_jump(page, context)
        frames = page.evaluate("""() => new Promise(resolve => {
            const deltas=[]; let last=performance.now();
            function tick(now) {
                if (deltas.length) deltas.push(now-last);
                else deltas.push(0);
                last=now;
                if (deltas.length<91) requestAnimationFrame(tick);
                else resolve(deltas.slice(1).sort((a,b)=>a-b));
            }
            requestAnimationFrame(tick);
        })""")
        result["rafP95Ms"] = round(frames[math.ceil(len(frames)*0.95)-1], 2)
        result["passed"] = not result["errors"] and not result["failedRequests"]
    except Exception as exc:
        result.update(passed=False, failure=str(exc))
        page.screenshot(path=OUT/f"{key}-failure.png")
    finally:
        context.close()
        browser.close()
    return key, result


def select_character(page):
    choice = page.get_by_role("button", name="Dũng", exact=False).first
    if choice.is_visible():
        choice.click()


if __name__ == "__main__":
    with sync_playwright() as pw:
        cases = [(pw.chromium, 1440, 900, 1, False),
                 (pw.chromium, 768, 1024, 1, True),
                 (pw.chromium, 390, 844, 2, True),
                 (pw.chromium, 390, 844, 3, True),
                 (pw.chromium, 320, 568, 2, True),
                 (pw.firefox, 1024, 768, 1, False),
                 (pw.webkit, 390, 844, 2, True)]
        results = {}
        for case in cases:
            key, record = run_case(*case)
            results[key] = record
            print(key, record.get("failure", record["passed"]), flush=True)
        (OUT/"browser.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
        sys.exit(any(not record["passed"] for record in results.values()))
