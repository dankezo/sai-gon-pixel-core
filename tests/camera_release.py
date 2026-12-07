"""Kiểm quyền camera bằng thiết bị giả và kiểm vị trí máy ảnh trên hai mươi phố."""
import sys
from playwright.sync_api import sync_playwright
from street_acceptance import continue_save
from browser import OUT

def camera(browser,url):
    context=browser.new_context(viewport={"width":390,"height":844},has_touch=True,permissions=["camera"])
    page=context.new_page()
    page.add_init_script("""const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      window.streams=[];window.constraints=[];navigator.mediaDevices.getUserMedia=async c=>{
        constraints.push(c);const s=await get(c);streams.push(s);return s}""")
    continue_save(page,url,camera=True,film=4)
    page.keyboard.press("c")
    page.get_by_role("button",name="Ảnh của bạn").click()
    assert page.evaluate("constraints.length===0")
    source=page.get_by_role("dialog",name="Chọn ảnh chân dung")
    source.get_by_role("button",name="Mở camera").click()
    source.get_by_role("button",name="Chụp").wait_for()
    assert page.evaluate("constraints[0].audio===false && streams[0].getAudioTracks().length===0")
    page.screenshot(path=OUT/"xin-camera-mobile.png")
    source.get_by_role("button",name="Quay lại").click()
    assert page.evaluate("streams[0].getTracks()[0].readyState==='ended'")
    page.get_by_role("button",name="Ảnh của bạn").click()
    source.get_by_role("button",name="Mở camera").click()
    source.get_by_role("button",name="Chụp").click()
    assert page.evaluate("streams[1].getTracks()[0].readyState==='ended' && __sg.save.film===4")
    page.get_by_role("button",name="Dùng nhân vật").click()
    page.evaluate("() => {navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('','NotAllowedError'));}")
    page.get_by_role("button",name="Ảnh của bạn").click()
    source.get_by_role("button",name="Mở camera").click()
    source.get_by_text("Quyền camera chưa được cấp.",exact=False).wait_for()
    with page.expect_file_chooser():
        source.get_by_role("button",name="Chọn ảnh").click()
    assert not source.is_visible()
    context.close()

def streets(browser,url):
    p=browser.new_page(viewport={"width":1280,"height":720})
    continue_save(p,url)
    p.keyboard.press("t"); assert p.locator("#keys").evaluate("v=>v.open")
    p.keyboard.press("t"); assert not p.locator("#keys").evaluate("v=>v.open")
    p.keyboard.press("p")
    p.get_by_role("button",name="Về tác giả").click()
    p.wait_for_function("document.querySelector('.author-note img')?.naturalWidth>0")
    assert p.locator(".author-links a").count()==3
    p.screenshot(path=OUT/"danny-tac-gia.png")
    p.get_by_role("button",name="Quay lại").click()
    p.get_by_role("button",name="Tiếp tục",exact=True).click()
    ids=p.evaluate("__sg.itinerary.map(m=>m.site.id)")
    for site in ids:
        p.evaluate("id=>__sg.setLocation(id)", site)
        p.wait_for_function("id=>document.querySelector('#stage').dataset.ready===id",arg=site)
        cameras = p.evaluate("__sg.world.spots.filter(s=>s.kind==='camera')")
        assert len(cameras) == int(site == "dinh"), (site, cameras)
        if cameras:
            p.evaluate("s=>{const w=__sg.world; w.x=s.x; w.y=s.y; w.vy=0}", cameras[0])
            p.wait_for_function("__sg.save.film===2")
    p.evaluate("__sg.setLocation('dinh')")
    p.reload(wait_until="networkidle")
    from browser import enter_street
    enter_street(p)
    assert p.evaluate("__sg.save.cameraStops.length===1 && __sg.save.film===2")
    p.evaluate("()=>{const w=__sg.world;const c=w.spots.find(s=>s.kind==='camera');w.x=c.x;w.y=c.y}")
    p.wait_for_timeout(300)
    assert p.evaluate("__sg.save.film===2")
    print("Máy ảnh chỉ có ở Dinh. Quay lại vẫn giữ hai kiểu phim.",flush=True)
    p.close()

def gold(browser,url):
    p=browser.new_page(viewport={"width":1120,"height":700})
    continue_save(p,url,camera=True,film=6,atLake=True,lakeStep="camera",jobs=["fish","guitar"])
    p.get_by_role("button",name="Đi tới máy ảnh",exact=True).click()
    p.wait_for_selector('.lake-stage[data-step="group"]')
    assert p.evaluate("__sg.save.lakeFilm===1 && __sg.save.film===7")
    assert "[C]" in p.locator(".group-lens").inner_text()
    p.get_by_role("button",name="Đến chiếu bài",exact=True).click()
    p.get_by_role("button",name="Căn ảnh cả nhóm",exact=True).wait_for()
    p.keyboard.press("c")
    p.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).wait_for()
    p.keyboard.press("e")
    p.get_by_role("button",name="Cất ảnh").wait_for()
    assert p.evaluate("__sg.save.lakeFilm===0 && __sg.save.film===7 && __sg.save.cameraStops.filter(i=>i==='may-anh-vang').length===1")
    p.close()

if __name__=="__main__":
    with sync_playwright() as pw, pw.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]) as browser:
        camera(browser,sys.argv[1])
        streets(browser,sys.argv[1])
        gold(browser,sys.argv[1])
