"""Tái mở ảnh, thử chụp lại, tải bản PNG khi IndexedDB báo hết dung lượng."""

import json
from playwright.sync_api import sync_playwright
from browser import enter_street, URL, OUT
from journey import close_modal
from street_acceptance import pick_up_camera, visit, walk


def start(page):
    visit(page,URL)
    pick_up_camera(page)
    walk(page,228,-1)
    page.wait_for_timeout(160)
    page.keyboard.press("e")
    close_modal(page)


def take(page):
    page.keyboard.press("c")
    page.locator("#selfie-preview").wait_for(state="visible")
    page.get_by_role("button",name="Chụp ảnh",exact=True).click()


if __name__ == "__main__":
    report={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={"width":390,"height":844}, has_touch=True, device_scale_factor=2)
        start(page)
        take(page)
        page.wait_for_function("window.__sg.save.photos.length>0")
        take(page)
        page.wait_for_function("new Set(window.__sg.save.photos).size===2")
        page.reload()
        enter_street(page)
        page.locator("#album").click()
        page.get_by_role("button",name="Ảnh chụp").click()
        page.wait_for_function("document.querySelector('.entry img')?.naturalWidth>0")
        report["photoWidth"]=page.locator(".entry img").first.evaluate("img=>img.naturalWidth")
        assert page.locator(".entry img").count()==2
        page.screenshot(path=OUT/"album-photo.png")
        close_modal(page)
        x=page.evaluate("window.__sg.world.x")
        page.set_viewport_size({"width":844,"height":390})
        page.wait_for_timeout(180)
        assert page.evaluate("window.__sg.world.x") == x
        assert page.locator("#game").evaluate("c=>c.width>c.height")
        report["rotationKeepsPosition"]=True
        page.close()

        limited=browser.new_page()
        limited.add_init_script("""IDBObjectStore.prototype.put=function(){
            throw new DOMException('Test quota','QuotaExceededError');
        }""")
        start(limited)
        take(limited)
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
