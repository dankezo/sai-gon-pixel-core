"""Chơi vòng 0, thử cảm ứng, xem món đến cuối, cứu thương và nối lại cảnh kết."""
from pathlib import Path
import json
import sys
from playwright.sync_api import sync_playwright
from browser import OUT, URL, enter_street
from street_acceptance import continue_save

def trial(page):
    page.add_init_script("""{
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function() {
            if (this.src.endsWith('/sfx/cabin.mp3')) window.qaCabin = this;
            return play.call(this);
        };
    }""")
    page.goto(URL,wait_until="networkidle")
    page.get_by_role("button",name="Chơi ngay",exact=True).click()
    intro=page.locator(".sg-intro")
    page.locator(".sg-cabin").wait_for()
    page.wait_for_function("window.qaCabin?.currentTime > .1")
    page.wait_for_timeout(450);page.screenshot(path=OUT/"chuyen-bay-den.png")
    page.wait_for_selector('[data-mode="practice"]',timeout=18000)
    assert page.evaluate("qaCabin.ended && qaCabin.duration > 4")
    page.keyboard.down("ArrowRight")
    page.locator(".sg-read-sign:visible").wait_for()
    page.keyboard.up("ArrowRight")
    page.keyboard.press("e")
    reader=page.get_by_role("dialog",name="Biển hướng dẫn")
    reader.wait_for()
    assert reader.get_by_role("heading",name="Đi bộ trên vỉa hè").is_visible()
    assert reader.locator("canvas").is_visible()
    scene=page.locator(".sg-intro-scene")
    initial=scene.evaluate("c=>c.toDataURL()")
    page.wait_for_function("prev=>document.querySelector('.sg-intro-scene').toDataURL()!==prev",arg=initial)
    reader.get_by_role("button",name="Đi tiếp").click()
    page.keyboard.down("ArrowRight")
    page.wait_for_selector('[data-lesson="camera"]')
    page.wait_for_function("document.querySelector('.sg-intro-keys').textContent.includes('Nhảy tại đây')",polling="raf")
    page.keyboard.up("ArrowRight")
    page.keyboard.down("Space")
    page.wait_for_selector('[data-lesson="photo"]',timeout=3000)
    page.keyboard.up("ArrowRight");page.keyboard.up("Space")
    page.get_by_role("button",name="Mở máy ảnh",exact=True).click()
    pose=page.get_by_role("button",name="Đổi dáng chụp",exact=False)
    pose.click()
    assert "Vẫy tay" in pose.inner_text()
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
    assert page.locator("#quest").is_visible() and page.locator("#ride-button").is_visible()
    assert page.evaluate("!window.__sg.save.camera")

def controls(page,context):
    page.goto(URL,wait_until="networkidle")
    page.get_by_role("button",name="Cần gạt",exact=True).click()
    enter_street(page)
    rect=page.locator("#stick").bounding_box()
    assert rect and page.locator("#arrows").is_hidden()
    x=rect['x']+rect['width']/2;y=rect['y']+rect['height']/2
    c=context.new_cdp_session(page)
    def pt(kind,points):c.send("Input.dispatchTouchEvent",dict(type=kind,touchPoints=points))
    before=page.evaluate("window.__sg.world.x")
    pt("touchStart",[dict(id=1,x=x,y=y)])
    pt("touchMove",[dict(id=1,x=x+23,y=y)]);page.wait_for_timeout(420);pt("touchEnd",[])
    after=page.evaluate("window.__sg.world.x")
    assert after>before+8,(before,after)
    c.detach()
    page.locator("#pause").click()
    page.locator("dialog[open]").get_by_role("button",name="Cài đặt").click()
    page.get_by_role("button",name="Cảm ứng · Cần gạt").click()
    page.get_by_role("button",name="Xong").click()
    assert page.locator("#arrows").is_visible()

def meals(page):
    continue_save(page,URL,x=470)
    def order():
        page.keyboard.press("e")
        page.get_by_role("button",name="Đồ chua",exact=True).click()
    order()
    video=page.locator(".dining-scene video")
    video.wait_for()
    page.wait_for_function("document.querySelector('video')?.currentTime>.14",timeout=7000)
    page.keyboard.press("Escape")
    assert page.evaluate("window.__sg.save.foods.length") == 0
    order()
    page.wait_for_function("document.querySelector('video')?.currentTime>1.85")
    page.screenshot(path=OUT/"bua-an-goc-nhin.png")
    page.wait_for_function("window.__sg.save.foods.includes('food-0-0')",timeout=8000)
    assert not page.locator("dialog[open]").count()
    continue_save(page,URL,x=568)
    page.locator("#ride-button").click()
    assert page.evaluate("window.__sg.world.rideLeft>9")

def rescue(page):
    continue_save(page,URL,chapter=3,unlocked=3,x=1114,stamps=["dinh"])
    page.wait_for_function("document.querySelector('#stage').dataset.ready===__sg.world.mapId")
    page.evaluate("__sg.world.x=__sg.world.dogHome")
    page.wait_for_function("window.__sg.world.hearts===2")
    x=page.evaluate("window.__sg.world.x")
    page.wait_for_timeout(500)
    assert page.evaluate("window.__sg.world.x")==x
    page.wait_for_function("window.__sg.world.hearts===0",timeout=9000)
    page.wait_for_function("window.__sg.world.mapId==='binhtay'",timeout=4000)
    assert page.evaluate("window.__sg.world.hearts===3 && window.__sg.save.stamps.includes('dinh')")
    assert page.evaluate("__sg.world.delivery>1.5 && __sg.world.x===__sg.world.checkpoint")
    page.wait_for_function("__sg.world.delivery<1.4 && __sg.world.delivery>.7")
    page.screenshot(path=OUT/"xe-cuu-thuong-tra-khach.png")
    page.wait_for_function("__sg.world.delivery===0")
    assert page.evaluate("__sg.world.x===__sg.world.checkpoint")

def lake_resume(page):
    page.goto(URL,wait_until="networkidle");enter_street(page)
    ids=page.evaluate("__sg.itinerary.map(m=>m.site.id)")
    continue_save(page,URL,chapter=4,unlocked=4,stamps=ids,hero="Trang",jobs=["fish","guitar"])
    page.locator("#map-open").click()
    page.get_by_role("button",name="Bờ hồ lúc xế chiều").click()
    page.wait_for_function("document.querySelector('.lake-stage')?.dataset.step==='welcome'",timeout=12000)
    assert page.locator(".lake-caption h2").inner_text()=="Trích"
    page.get_by_role("button",name="Tiếp",exact=True).click()
    assert page.locator(".lake-duet").get_attribute("data-speaker")=="hero"
    page.get_by_role("button",name="Ra bờ cát").click()
    page.screenshot(path=OUT/"ho-xe-chieu.png")
    from lakeside import reach_photo_group
    reach_photo_group(page)
    page.get_by_role("button",name="Chụp ảnh cả nhóm").click()
    page.get_by_role("button",name="Đi tới võng").wait_for()
    page.reload(wait_until="networkidle")
    enter_street(page)
    page.get_by_role("button",name="Đi tới võng").click()
    page.get_by_role("button",name="Ngủ võng").click()
    page.get_by_role("button",name="Mở mắt").click(timeout=10000)
    assert page.evaluate("window.__sg.save.lakeStep==='night' && window.__sg.save.atLake")
    page.get_by_role("button",name="Bản đồ",exact=True).last.click()
    assert page.locator("#modal").is_visible()
    page.locator("#modal .close").click()
    assert page.locator(".lake-stage[data-step=night]").is_visible()
    page.locator(".lake-toolbar").get_by_role("button",name="Sổ dấu",exact=True).click()
    page.get_by_role("button",name="Ảnh chụp").click()
    page.wait_for_function("document.querySelector('.entry img')?.naturalWidth===900")

if __name__=="__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        errors=[]
        for fn in [trial,controls,meals,rescue,lake_resume]:
            c=b.new_context(viewport={"width":390,"height":844} if fn in (controls,lake_resume) else {"width":1280,"height":800},has_touch=fn in (controls,lake_resume))
            page=c.new_page();page.set_default_timeout(6000)
            page.on("pageerror",lambda e:errors.append(str(e)))
            if fn==controls:fn(page,c)
            else:fn(page)
            print(fn.__name__,"OK",flush=True);c.close()
        assert not errors,errors
        b.close()
