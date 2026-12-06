"""Kiểm các điểm đến, lá thư, thể lực, nháy máy, xuống xe và quay lại hồ."""
import json,sys
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright
from lakeside import reach_hammock
from browser import OUT,enter_street
from street_acceptance import continue_save

def check(browser,url):
    pg=browser.new_page(viewport={"width":1280,"height":800})
    errors=[];pg.on('pageerror',lambda err: errors.append(str(err)))
    continue_save(pg,url,camera=True)
    maps=pg.evaluate("__sg.itinerary.map(m=>({id:m.site.id,x:m.site.x,kind:m.site.kind}))")
    gaps={}
    for m in maps:
        pg.evaluate("id=>__sg.setLocation(id)",m["id"])
        gaps[m["id"]]=round(pg.evaluate("__sg.world.photoX")-m["x"])
        assert abs(gaps[m['id']])>=100,(m,gaps[m['id']])
    pg.evaluate("__sg.setLocation('dinh')")
    pg.wait_for_timeout(500)
    pg.evaluate("__sg.world.x=__sg.world.checkpoint");pg.wait_for_timeout(500)
    pg.screenshot(path=OUT/"diem-hoi-suc-moi.png")
    pg.keyboard.down("Shift");pg.keyboard.down("ArrowRight");pg.wait_for_timeout(350)
    assert pg.evaluate("__sg.world.stamina < .99 && __sg.world.vx > 140")
    assert pg.locator("#stamina").is_visible()
    pg.keyboard.up("Shift");pg.keyboard.up("ArrowRight");pg.wait_for_timeout(900)
    assert pg.evaluate("__sg.world.stamina===1")
    pg.evaluate("__sg.world.x=__sg.world.start+106")
    pg.keyboard.press("r");pg.wait_for_function("__sg.world.calledBike");pg.keyboard.press("r");pg.wait_for_function("__sg.world.rideLeft>0")
    pg.keyboard.press("q");assert pg.evaluate("__sg.world.rideLeft===0 && __sg.world.fuelWait()>0")
    pg.evaluate("__sg.world.x=__sg.location.site.x");pg.wait_for_timeout(500)
    pg.screenshot(path=OUT/"la-thu-diem-dong-dau.png")
    pg.keyboard.press("e");pg.wait_for_function("document.querySelector('.location-photo img')?.naturalWidth>150")
    pg.screenshot(path=OUT/"doc-anh-tu-lieu.png");pg.locator("dialog .close").click()
    pg.keyboard.press("b");pg.screenshot(path=OUT/"so-dau-moi.png")
    seen=[]
    for i in range(5):
        names=pg.locator(".passport-stamp").all_text_contents();seen+=names
        if i<4:pg.get_by_role("button",name="Trang dấu sau").click()
    assert len(seen)==20
    pg.locator("dialog .close").click()
    pg.evaluate("__sg.world.x=__sg.world.photoX");pg.keyboard.press("e")
    pg.locator("#selfie-preview").wait_for()
    pg.evaluate("""window.__flash=false;new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.classList?.contains('shutter-flash'))))window.__flash=true}).observe(document.querySelector('#stage'),{childList:true})""")
    pg.get_by_role('button',name='Chụp ảnh',exact=True).click();pg.wait_for_function("window.__flash")
    seals=[m['id'] for m in maps if m['kind']=='stamp']
    continue_save(pg,url,stamps=seals,finished=True,photos=["lakeside#buoi-chieu"],jobs=["fish","guitar"],lakeStep="complete",atLake=False)
    pg.evaluate("""() => {
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function() {
            if (this.src.endsWith('/music/gio-ngang-bo-cat.mp3')) window.qaLakePiano = this;
            return play.call(this);
        };
    }""")
    pg.keyboard.press("m");pg.get_by_role('button',name='Bờ hồ lúc xế chiều').click()
    reach_hammock(pg)
    pg.get_by_role('button',name='Xem buổi tối').click()
    assert pg.locator('.lake-stage').get_attribute('data-step')=='roam'
    pg.get_by_role('button',name='Xem xế chiều').click(timeout=15000)
    pg.get_by_role('button',name='Bản đồ',exact=True).last.click()
    pg.get_by_role('button',name='Bờ hồ lúc xế chiều').click()
    reach_hammock(pg)
    assert pg.get_by_role('button',name='Xem buổi tối').is_visible()
    pg.wait_for_function("window.qaLakePiano?.currentTime > .2 && !qaLakePiano.paused",
                         timeout=20000)
    audio_loaded=pg.evaluate("qaLakePiano.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA")
    assert audio_loaded
    assert not errors,errors
    pg.close()
    mobile=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    continue_save(mobile,url,camera=True)
    mobile.evaluate("__sg.world.x=__sg.world.start+106")
    mobile.locator("#ride-button").tap()
    mobile.wait_for_function("__sg.world.rideLeft>0")
    assert "Xuống xe" in mobile.locator("#ride-button").inner_text()
    mobile.locator("#ride-button").tap()
    mobile.wait_for_function("__sg.world.rideLeft===0 && __sg.world.fuelWait()>0")
    mobile.close()
    return {"diem":len(maps),"khoangCachNhoNhat":min(map(abs,gaps.values())),"trangSo":5,"theLuc":True,"xuongXeQ":True,"xuongXeCamUng":True,"denHoLanHai":True,"piano":audio_loaded}
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(); result=check(b,sys.argv[1]);b.close()
    print(json.dumps(result,ensure_ascii=False))
