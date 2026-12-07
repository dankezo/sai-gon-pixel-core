"""Chạy trên bản build với ?qa, cả Chromium và WebKit."""
import sys
from playwright.sync_api import sync_playwright
from browser import OUT, wait_for_scene
from street_acceptance import continue_save

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4212/?qa"


def center(locator):
    r = locator.bounding_box()
    return {"x": r["x"] + r["width"] / 2, "y": r["y"] + r["height"] / 2}


def layout(page, w, h):
    page.set_viewport_size({"width": w, "height": h})
    page.goto(URL)
    wait_for_scene(page)
    page.locator(".sg-intro-cta").wait_for()
    page.wait_for_timeout(650)
    bounds = page.locator(".sg-intro-landing button:visible,.sg-intro-landing > :is(h1,p):visible").evaluate_all(
        "(items)=>items.map(e=>[e.innerText,...['left','top','right','bottom'].map(k=>e.getBoundingClientRect()[k])])")
    assert all(x >= 0 and y >= 0 and right <= w+1 and bottom <= h+1
               for _, x, y, right, bottom in bounds), (w, h, bounds)
    page.screenshot(path=OUT / f"mobile-title-{w}x{h}.png")


def check_hud(page):
    nav = page.locator(".hud-actions")
    assert nav.locator(":scope > :visible").evaluate_all("(es)=>es.map(e=>e.id)") == ["keys", "map-open", "pause"]
    tips = nav.locator("summary")
    tips.tap()
    help_text = page.locator("#keys .touch-help")
    assert help_text.is_visible()
    assert help_text.bounding_box()["y"] >= tips.bounding_box()["y"] + 42
    assert help_text.bounding_box()["x"] >= 0
    tips.tap()
    assert not help_text.is_visible()
    assert page.locator("#travel-counts #stamp-count").is_visible()
    rows = page.locator("#quest span").all()
    assert len(rows) >= 3
    assert "Việc phố" not in page.locator("#quest").inner_text()
    if page.viewport_size["height"] < page.viewport_size["width"]:
        assert not any(row.is_visible() for row in rows)
        assert page.locator(".quest-summary").is_visible()
        page.locator("#quest").tap()
        assert page.locator(".street-checklist li").count() == len(rows)
        page.get_by_role("button",name="Đi tiếp",exact=True).tap()
    else:
        assert not page.locator(".quest-summary").is_visible()
        assert all(b.bounding_box()["y"] >= a.bounding_box()["y"] + a.bounding_box()["height"] - 1
                   for a,b in zip(rows, rows[1:]))
        assert page.locator("#travel-counts #camera").bounding_box()["y"] >= rows[-1].bounding_box()["y"] + rows[-1].bounding_box()["height"] - 1
    page.get_by_role("button",name="Thu gọn thông tin").tap()
    for selector in ["#quest","#travel-counts","#hearts"]:
        assert page.locator(selector).is_hidden()
    page.get_by_role("button",name="Hiện thông tin").tap()
    assert page.locator("#quest").is_visible()
    nav.locator("#map-open").tap()
    page.wait_for_selector("#modal[open]")
    page.get_by_role("button", name="Đóng", exact=True).tap()
    page.wait_for_selector("#modal", state="hidden")
    page.locator("#pause").tap()
    page.wait_for_selector("#modal[open]")
    page.get_by_role("button", name="Tiếp tục", exact=True).tap()
    page.screenshot(path=OUT / f"mobile-hud-{page.viewport_size['width']}.png")


def hold_two_keys(page):
    cdp = page.context.new_cdp_session(page)
    right = dict(center(page.locator('#touch [data-key="right"]')), id=1)
    jump = dict(center(page.locator('#touch [data-key="jump"]')), id=2)
    start = page.evaluate("__sg.world.x")
    def fingers(event, points):
        cdp.send("Input.dispatchTouchEvent", {"type": event, "touchPoints": points})
    fingers("touchStart", [right])
    page.wait_for_timeout(1050)
    assert page.evaluate("__sg.world.x") > start + 40
    fingers("touchStart", [right,jump])
    page.wait_for_function("!__sg.world.grounded", timeout=1500)
    fingers("touchEnd", [jump])
    middle = page.evaluate("__sg.world.x")
    page.wait_for_timeout(250)
    fingers("touchEnd", [])
    assert page.evaluate("__sg.world.x") > middle + 8
    assert page.evaluate("visualViewport.scale===1 && !getSelection().toString()")
    page.wait_for_function("__sg.world.grounded")

def check_selfie_target(page):
    page.evaluate("__sg.world.x = __sg.world.photoX")
    button = page.get_by_role("button", name="Chụp selfie", exact=True)
    button.wait_for()
    page.wait_for_function("""() => {
      const b=document.querySelector('#context').getBoundingClientRect();
      const jump=document.querySelector('#touch [data-key="jump"]').getBoundingClientRect();
      return b.height>=44 && Math.abs(b.right-jump.right)<2 && jump.top-b.bottom>=3 && jump.top-b.bottom<=12;
    }""")
    assert button.evaluate("b=>getComputedStyle(b,'::after').borderTopWidth") == "2px"
    button.tap()
    page.locator("#selfie-preview").wait_for()
    page.get_by_role("button", name="Đóng", exact=True).tap()


def cathedral_layout(page, engine):
    page.evaluate("__sg.setLocation('ducba')")
    page.wait_for_function("document.querySelector('#stage').dataset.ready === 'ducba'")
    wait_for_scene(page)
    page.wait_for_timeout(2000)
    for width,height in [(667,280),(844,320),(932,355)]:
        page.set_viewport_size({"width":width,"height":height})
        page.evaluate("""() => {
          const w=__sg.world;
          Object.assign(w,{x:w.dogHome-45,y:0,dogRest:0,grace:0,dogActive:false,dogAway:false});
        }""")
        page.wait_for_function("document.querySelector('#toast').textContent.includes('Chó đuổi')")
        page.evaluate("Object.assign(__sg.world,{x:__sg.world.photoX,grace:0,dogRest:3}) && true")
        page.get_by_role("button",name="Chụp selfie",exact=True).wait_for()
        page.wait_for_timeout(220)
        issue = page.evaluate("""() => {
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const visible=n=>n.getBoundingClientRect().width>0;
          const hit=(a,b)=>a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom;
          const keys = [...document.querySelectorAll('#touch button:not(#context),.hud-actions button,.hud-actions summary')].filter(visible);
          const toast=rect('#toast'), photo=rect('#context'), trip=rect('.trip-hud');
          if (!toast.width || !toast.height) return 'missing warning';
          if (trip.height>innerHeight*.34 || trip.width>innerWidth*.38) return 'status takes too much room';
          if ([trip,photo].some(r=>hit(toast,r)) || hit(trip,photo)) return 'overlapping status, warning or selfie';
          if (keys.some(k=>[toast,photo,trip].some(r=>hit(k.getBoundingClientRect(),r)))) return 'overlapping control';
          if (keys.some(k=>!k.contains(document.elementFromPoint(k.getBoundingClientRect().x+k.offsetWidth/2,k.getBoundingClientRect().y+k.offsetHeight/2)))) return 'blocked control';
          return '';
        }""")
        assert not issue, (engine,width,height,issue)
        if width == 844 and engine == "webkit":
            page.screenshot(path=OUT / "duc-ba-dien-thoai-ngang.png")
        check_selfie_target(page)


def phone(browser, engine):
    page = browser.new_page(viewport={"width":667,"height":280}, has_touch=True, is_mobile=True, device_scale_factor=2)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    if engine == "webkit":
        page.emulate_media(reduced_motion="reduce")
    for w,h in [(667,280),(844,320),(320,568),(390,720)]:
        layout(page,w,h)
    # Record actual canvas draw calls against the caption of that frame.
    page.evaluate("""() => {
      window.shots = {plane: 0, descent: 0, wrong: 0};
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
        if (this.canvas.closest('.sg-intro[data-mode=flight]')) {
          const pilot = document.querySelector('.sg-cabin strong').textContent === 'Tiếp viên';
          const plane = image.src?.includes('scene-props') && args[0]===384 && args[1]===256;
          const actor = image.src?.includes('actors-');
          if (plane) shots.plane++;
          if (actor) shots.descent++;
          const sky = image.src?.includes('scene-sky');
          const terminal = image.src?.includes('scene-terminal');
          if ((plane || sky) && !pilot || (actor || terminal) && pilot) shots.wrong++;
        }
        return draw.call(this,image,...args);
      };
    }""")
    page.get_by_role("button",name="Chơi ngay",exact=True).tap()
    page.wait_for_function("document.querySelector('.sg-cabin strong')?.textContent==='Tiếp viên'")
    page.wait_for_timeout(450)
    page.screenshot(path=OUT / "mobile-cruise.png")
    page.wait_for_function("document.querySelector('.sg-cabin strong')?.textContent==='Dũng'", timeout=12000)
    page.wait_for_timeout(450)
    page.screenshot(path=OUT / "mobile-parachute.png")
    shots = page.evaluate("shots")
    assert shots["plane"] and shots["descent"] and not shots["wrong"], shots
    page.get_by_role("button",name="Bỏ qua",exact=True).tap()
    page.wait_for_selector('[data-mode="practice"]')
    continue_save(page,URL,camera=True,film=2)
    for w,h in [(320,568),(844,320)]:
        page.set_viewport_size({"width":w,"height":h})
        page.wait_for_timeout(220)
        check_hud(page)
        check_selfie_target(page)
    if engine == "chromium":
        hold_two_keys(page)
    bike = page.locator("#touch #ride-button")
    bike.tap()
    page.wait_for_function("__sg.world.rideLeft>0")
    assert bike.get_attribute("aria-pressed") == "true"
    bike.tap()
    page.wait_for_function("__sg.world.fuelWait()>0 && !__sg.world.rideLeft")
    first = int(page.locator("#ride-seconds").inner_text())
    page.wait_for_function("n=>Number(document.querySelector('#ride-seconds').textContent)<n",arg=first)
    cathedral_layout(page,engine)
    assert not errors,errors
    print(engine, "đạt kiểm tra cảm ứng, bố cục và cảnh mở đầu", flush=True)
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        for engine in sys.argv[2:] or ["chromium", "webkit"]:
            with getattr(pw,engine).launch() as browser:
                phone(browser,engine)
                desktop = browser.new_page(viewport={"width":1280,"height":720})
                continue_save(desktop,URL)
                hint = desktop.locator("#keys summary")
                small = hint.locator(".tips-key").bounding_box()
                assert small["y"] + small["height"] < hint.bounding_box()["y"]
                desktop.keyboard.press("t")
                assert desktop.locator("#keys").get_attribute("open") is not None
                desktop.close()
