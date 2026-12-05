"""Tái mở ảnh, thử chụp lại, tải bản PNG khi IndexedDB báo hết dung lượng."""

import json
from playwright.sync_api import sync_playwright
from browser import URL, OUT, select_character
from journey import WALK, close_modal


def start(page):
    page.goto(URL, wait_until="networkidle")
    page.locator("#start").click()
    select_character(page)
    page.evaluate(WALK, page.evaluate("window.__sg.world.spots[0]"))
    page.keyboard.press("e")
    close_modal(page)


if __name__ == "__main__":
    report={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={"width":390,"height":844}, has_touch=True, device_scale_factor=2)
        start(page)
        page.keyboard.press("p")
        page.wait_for_function("window.__sg.save.photos.includes('dinh')")
        page.keyboard.press("p")
        page.wait_for_timeout(100)
        assert page.evaluate("window.__sg.save.photos.length") == 1
        page.reload()
        page.locator("#album").click()
        page.get_by_role("button",name="Ảnh chụp").click()
        page.wait_for_function("document.querySelector('.entry img')?.naturalWidth>0")
        report["photoWidth"]=page.locator(".entry img").evaluate("img=>img.naturalWidth")
        page.screenshot(path=OUT/"album-photo.png")
        close_modal(page)
        page.locator("#start").click()
        x=page.evaluate("window.__sg.world.x")
        page.set_viewport_size({"width":844,"height":390})
        page.wait_for_timeout(180)
        assert page.evaluate("window.__sg.world.x") == x
        assert page.locator("#game").evaluate("c=>c.width") == 480
        report["rotationKeepsPosition"]=True
        page.close()

        limited=browser.new_page()
        limited.add_init_script("""IDBObjectStore.prototype.put=function(){
            throw new DOMException('Test quota','QuotaExceededError');
        }""")
        start(limited)
        limited.keyboard.press("p")
        link=limited.get_by_role("link",name="Tải ảnh")
        link.wait_for()
        png=link.evaluate("async a=>Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer()).slice(0,8))")
        assert png == [137,80,78,71,13,10,26,10]
        assert limited.evaluate("window.__sg.save.stamps.includes('dinh')")
        report["quotaDownloadPNG"]=True
        limited.close()

        blocked=browser.new_page()
        blocked.add_init_script("""Storage.prototype.setItem=Storage.prototype.getItem=()=>{throw new DOMException('No storage','SecurityError')}""")
        start(blocked)
        assert blocked.evaluate("window.__sg.save.stamps.includes('dinh')")
        report["progressInMemory"]=True
        blocked.close()
        browser.close()
    (OUT/"storage.json").write_text(json.dumps(report,ensure_ascii=False,indent=2), encoding="utf-8")
