"""Chạm các nút tại vị trí hiển thị, kể cả khi xoay máy trong khung ngắm."""
import sys
from playwright.sync_api import sync_playwright
from street_acceptance import continue_save
from browser import OUT

def reachable(locator):
    assert locator.evaluate("""e => {
      const r=e.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
      const hit=e.getRootNode().elementFromPoint(x,y);
      return r.width>=43 && r.height>=43 && r.left>=0 && r.top>=0 &&
        r.bottom<=innerHeight+.5 && r.right<=innerWidth+.5 && e.contains(hit);
    }"""), (locator.inner_text(), locator.bounding_box())

def check(browser, url, engine):
    p = browser.new_page(viewport={"width":390,"height":680}, has_touch=True, is_mobile=True)
    errors = []
    p.on("pageerror",lambda e: errors.append(str(e)))
    continue_save(p,url,camera=True,film=2)
    p.evaluate("()=>{const w=__sg.world;w.x=w.photoX;w.y=0;w.grace=30}")
    lens = p.locator("#context.lens-hit")
    lens.wait_for()
    p.locator("#scene-load").wait_for(state="hidden")
    p.wait_for_timeout(400)
    reachable(lens)
    assert lens.inner_text()=="Chụp"
    background = p.locator("#quest").evaluate("e=>getComputedStyle(e).backgroundColor")
    assert background=="rgba(0, 0, 0, 0)"
    lens.tap()
    snap = p.locator("#modal").get_by_role("button",name="Chụp ảnh",exact=True)
    snap.wait_for()
    for w,h in [(320,568),(667,280),(844,390),(390,680)]:
        p.set_viewport_size({"width":w,"height":h})
        p.wait_for_timeout(220)
        for b in p.locator("#modal-inner .actions button:visible").all():
            reachable(b)
        if engine=="chromium": p.screenshot(path=OUT/f"khung-chup-{w}x{h}.png")
    snap.tap()
    p.get_by_role("button",name="Cất ảnh").wait_for()
    assert p.evaluate("__sg.save.film===1 && __sg.save.photos.length===1")
    assert not errors, errors
    p.close()

def shore(browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True)
    continue_save(p,url,atLake=True,lakeStep="friends",mode="explore")
    p.locator("#scene-load").wait_for(state="hidden")
    assert p.locator(".lake-street-exit").is_hidden()
    right=p.get_by_role("button",name="Đi sang phải",exact=True)
    left=p.get_by_role("button",name="Đi sang trái",exact=True)
    rect=right.bounding_box()
    assert rect and left.is_visible()
    p.wait_for_timeout(1900)
    cdp=p.context.new_cdp_session(p)
    x=rect["x"]+rect["width"]/2
    y=rect["y"]+rect["height"]/2
    def finger(kind,xx):
        cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[] if kind=="touchEnd" else [{"x":xx,"y":y}]})
    finger("touchStart",x)
    near=p.locator(".friend-marker.at-target").first
    near.wait_for(timeout=6000)
    finger("touchEnd",x)
    assert near.locator("span").is_visible()
    p.screenshot(path=OUT/"choi-dan-cam-ung.png")
    near.tap()
    p.locator(".activity-chat[open], .activity[open]").first.wait_for()
    p.get_by_role("button", name="Để lát nữa").click()
    rect=left.bounding_box()
    x=rect["x"]+rect["width"]/2
    finger("touchStart",x)
    p.locator(".lake-stage").wait_for(state="detached",timeout=9000)
    finger("touchEnd",x)
    assert not p.evaluate("__sg.save.atLake")
    p.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        for name in ["chromium","webkit"]:
            with getattr(pw,name).launch() as b:
                check(b, sys.argv[1], name)
                if name=="chromium": shore(b, sys.argv[1])
                print(name, "đạt kiểm tra nút chụp và bố cục dọc/ngang", flush=True)
