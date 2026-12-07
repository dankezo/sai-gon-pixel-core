"""Kiểm bộ nhớ đệm trống, giữ hình khi đổi cảnh và các điểm chạm trên điện thoại."""
import sys
from playwright.sync_api import sync_playwright
from browser import OUT, wait_for_scene
from street_acceptance import continue_save


def run(browser,url):
    pg=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors=[]
    pg.on("pageerror",lambda error: errors.append(str(error)))
    terminal="**/art/scene-terminal.webp*"
    pg.route(terminal,lambda route:route.abort())
    pg.goto(url,wait_until="domcontentloaded")
    retry=pg.get_by_role("button",name="Thử lại")
    retry.wait_for(timeout=12000)
    assert pg.locator("#scene-load").is_visible()
    pg.unroute(terminal)
    retry.tap()
    wait_for_scene(pg)
    assert pg.get_by_role("button",name="Chơi ngay").is_visible()
    continue_save(pg,url,camera=True,mode="explore")
    pg.evaluate("""()=>{const w=__sg.world; w.x=w.photoX; w.grace=8}""")
    lens=pg.locator("#context.lens-hit")
    lens.wait_for()
    assert lens.inner_text()=="Selfie" and lens.get_attribute("aria-label")=="Chụp selfie"
    lens.tap()
    right=pg.get_by_role("button",name="Căn sang phải")
    right.wait_for()
    assert right.evaluate("b=>getComputedStyle(b).userSelect")== "none"
    bounds=right.bounding_box()
    session=pg.context.new_cdp_session(pg)
    px=bounds["x"]+bounds["width"]/2
    py=bounds["y"]+bounds["height"]/2
    session.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":px,"y":py,"id":1}]})
    pg.wait_for_timeout(820)
    session.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
    assert pg.evaluate("!getSelection().toString()")
    pg.keyboard.press("Escape")

    # Use an actual ground-level counter, keeping the feet and camera still horizontally.
    found=False
    for place in pg.evaluate("__sg.itinerary.map(m=>m.site.id)"):
        pg.evaluate("id=>__sg.setLocation(id)",place)
        found=pg.evaluate("""()=>{const w=__sg.world,stand=w.spots.find(s=>s.kind==='food'&&s.y===0);
            if(!stand) return false; w.x=stand.x;w.y=0;w.grace=8;return true}""")
        if found: break
    assert found
    wait_for_scene(pg)
    counter=pg.locator("#context",has_text="Ăn thử")
    counter.wait_for()
    top=counter.bounding_box()["y"]
    pg.keyboard.down("Space")
    pg.wait_for_function("__sg.world.y < -9")
    assert abs(counter.bounding_box()["y"]-top)<=1
    pg.keyboard.up("Space")

    held=[]
    pg.route("**/art/lake-camp.webp*",lambda route:held.append(route))
    pg.locator("#map-open").tap()
    pg.get_by_role("button",name="Bờ hồ lúc xế chiều").tap()
    pg.wait_for_function("document.querySelector('#scene-load').classList.contains('held-frame')")
    pg.wait_for_timeout(360)
    assert held and pg.locator(".lake-ready").count()==0
    def colours(canvas):
        return canvas.evaluate("""c=>{const s=document.createElement('canvas');s.width=64;s.height=32;
          const g=s.getContext('2d');g.drawImage(c,0,0,64,32);const a=g.getImageData(0,0,64,32).data,r=new Set();
          for(let i=0;i<a.length;i+=4)r.add([a[i]>>4,a[i+1]>>4,a[i+2]>>4].join());return r.size}""")
    assert colours(pg.locator("#scene-load canvas"))>30
    held[0].continue_()
    pg.locator(".lake-ready").wait_for()
    wait_for_scene(pg)
    assert colours(pg.locator(".lake-canvas"))>30
    pg.get_by_role("button",name="Tiếp",exact=True).tap()
    pg.get_by_role("button",name="Ra bờ cát",exact=True).tap()
    pg.keyboard.down("ArrowRight")
    try: pg.get_by_role("button",name="Ghé võng").wait_for(timeout=18000)
    finally: pg.keyboard.up("ArrowRight")
    pg.get_by_role("button",name="Ghé võng").tap()
    assert pg.locator(".lake-stage").get_attribute("data-step") == "friends"
    back=pg.get_by_role("button",name="‹ Về phố")
    r=back.bounding_box()
    assert r["width"]<145 and r["height"]<65 and r["y"]>700,r
    assert pg.locator(".lake-canvas").evaluate("c=>document.elementFromPoint(innerWidth*.3,innerHeight*.75)===c")
    pg.set_viewport_size({"width":1280,"height":720})
    pg.wait_for_timeout(120)
    wide=back.bounding_box()
    assert wide["x"]<40 and wide["y"]>620 and wide["width"]<145 and wide["height"]<65,wide
    assert pg.locator(".lake-canvas").evaluate("c=>document.elementFromPoint(innerWidth*.3,innerHeight*.75)===c")
    pg.screenshot(path=OUT/"ho-loi-ve-pho-ngang.png")
    back.tap()
    pg.locator(".lake-stage").wait_for(state="detached")
    assert pg.evaluate("!__sg.save.atLake && __sg.save.lakeStep==='friends'")
    assert not errors,errors
    session.detach()
    pg.close()
    print("Đạt tải lỗi và thử lại, ảnh phố trong lúc đợi bờ hồ, điểm chạm máy ảnh, giữ nút, quầy ăn khi nhảy, võng còn nhiệm vụ và lối về phố.")

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        run(browser,sys.argv[1])
        browser.close()
