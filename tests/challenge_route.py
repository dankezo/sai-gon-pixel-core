"""Kiểm biên của đủ 20 phố với túi đã có ảnh, thư, món ăn và nhiệm vụ, còn thiếu từng dấu."""
import sys
from playwright.sync_api import sync_playwright
from street_acceptance import continue_save

def run(browser, url):
    pg=browser.new_page(viewport={"width":1120,"height":700})
    continue_save(pg,url,mode="challenge")
    route=pg.evaluate("__sg.itinerary.map(m=>m.site.id)")
    other_work=["camera-step","ember-kitchen","river-lamps","market-bag","roof-photo"]
    collected=lambda tag:[f"{tag}-{ch}-{i}" for ch in range(5) for i in range(2)]
    continue_save(pg,url,mode="challenge",camera=True,film=5,viewpoints=route,foods=collected("food"),
                  secrets=collected("secret"),challenges=other_work,jobs=["bin","dance","cat"])
    for index,site in enumerate(route):
        print(site,flush=True)
        pg.wait_for_function("id=>document.querySelector('#stage').dataset.ready===id",arg=site)
        assert pg.evaluate("id=>!__sg.save.stamps.includes(id)",site),site
        pg.evaluate("__sg.world.x=__sg.world.length-15")
        pg.keyboard.down("ArrowRight");pg.wait_for_timeout(145);pg.keyboard.up("ArrowRight")
        assert pg.evaluate("__sg.world.mapId")==site and not pg.locator(".lake-stage").count(),site
        pg.evaluate("const w=__sg.world;w.x=__sg.location.site.x;w.y=0;w.vx=0;w.hurtFlash=0;w.grace=3")
        near=pg.evaluate("__sg.world.near()?.id")
        assert near==site,(site,near,pg.evaluate("[__sg.world.hearts,__sg.world.x,__sg.world.y]"))
        pg.keyboard.press("e")
        pg.wait_for_timeout(80)
        assert not pg.evaluate("id=>__sg.save.stamps.includes(id)",site),site
        film = pg.evaluate("__sg.save.film")
        pg.locator("dialog[open] .close").click()
        assert pg.evaluate("id=>__sg.save.stamps.includes(id)",site),site
        assert pg.evaluate("__sg.save.film") == film+6
        pg.evaluate("__sg.world.x=__sg.world.length-15")
        pg.keyboard.down("ArrowRight")
        try:
            if index<len(route)-1:pg.wait_for_function("id=>__sg.world.mapId===id",arg=route[index+1],timeout=4500)
            else:pg.wait_for_selector(".lake-stage",timeout=4500)
        finally:pg.keyboard.up("ArrowRight")
    assert len(pg.evaluate("__sg.save.stamps"))==20
    pg.close();print("Đạt 20 cửa phố ở Phiêu lưu. Selfie và dấu độc lập, nhận dấu cuối mở đường tới bờ hồ.",flush=True)
if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch();run(browser,sys.argv[1]);browser.close()
