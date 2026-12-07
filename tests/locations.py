"""Kiểm thử ranh giới, lưu màn, HUD, selfie và hai lựa chọn ở bờ hồ."""
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import OUT, enter_street
from street_acceptance import continue_save
from lakeside import play_lake

url=sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4191/?qa"

def location(page): return page.evaluate("__sg.location.site.id")
def jump_to(page,id): page.evaluate("id=>__sg.setLocation(id)",id)

def run(browser):
    page=browser.new_page(viewport={"width":1440,"height":900})
    errors=[]; missing=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("response",lambda r:missing.append(r.url) if r.status>=400 else None)
    page.add_init_script("""{const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){if(this.src.includes('/music/piano-')) window.lastStreetPiano=this;
        return play.call(this)};}""")
    continue_save(page,url,camera=True,music=True)
    route=page.evaluate("__sg.itinerary.map(m=>({id:m.site.id,ch:m.chapter,name:m.site.name,kind:m.site.kind}))")
    assert len(route)==len(set(r["id"] for r in route))==20
    seal_images=set()
    for index,m in enumerate(route):
        page.locator("#scene-load").wait_for(state="hidden")
        assert location(page)==m["id"],(location(page),m)
        expected="/music/piano-"+str(1+index//3)+".mp3"
        page.wait_for_function("suffix=>window.lastStreetPiano?.src.endsWith(suffix) && !lastStreetPiano.paused",arg=expected)
        seal=page.locator("#chapter-seal canvas")
        assert seal.get_attribute("data-site")==m["id"]
        seal_images.add(seal.evaluate("canvas=>canvas.toDataURL()"))
        assert page.evaluate("__sg.world.spots.filter(s=>['stamp','bonus','place'].includes(s.kind)).length") == 1
        assert page.evaluate("__sg.world.spots.filter(s=>s.kind==='selfie').length") == 1
        if index<len(route)-1:
            page.evaluate("__sg.world.x=__sg.world.length-19")
            page.keyboard.down("ArrowRight")
            page.wait_for_function("id=>__sg.location.site.id!==id",arg=m["id"],timeout=3000)
            page.keyboard.up("ArrowRight")
            page.wait_for_function("id=>document.querySelector('#stage').dataset.ready===id", arg=route[index+1]["id"])
            assert page.locator("#map-banner strong").inner_text()==route[index+1]["name"]
    assert len(seal_images)==20
    page.evaluate("__sg.world.x=__sg.world.start+17")
    page.keyboard.down("ArrowLeft")
    page.wait_for_function("__sg.world.mapId==='tandinh'")
    page.keyboard.up("ArrowLeft")
    page.reload(wait_until="networkidle");enter_street(page)
    assert location(page)=="tandinh"
    page.locator("#map-open").click()
    page.get_by_role("button",name="Phố lên đèn",exact=False).click()
    page.get_by_role("button",name="Phố đi bộ Bùi Viện",exact=False).click()
    assert location(page)=="buivien"
    for position in ["start+65","photoX","length-88"]:
        page.evaluate("__sg.world.x=__sg.world."+position);page.wait_for_timeout(820)
        page.screenshot(path=OUT/("bui-vien-"+position.replace("+","-")+".png"))
    page.evaluate("__sg.world.x=__sg.world.photoX")
    page.keyboard.press("e")
    page.get_by_role("button",name="Đổi bên").click()
    page.get_by_role("button",name="Chụp ảnh",exact=True).click()
    page.wait_for_function("__sg.save.photos.some(k=>k.startsWith('buivien#'))")
    assert page.evaluate("__sg.save.viewpoints.includes('buivien') && !__sg.save.stamps.includes('buivien')")
    page.evaluate("__sg.world.x=__sg.location.site.x")
    page.keyboard.press("e")
    page.get_by_role("button",name="Đi tiếp",exact=True).click()
    assert page.evaluate("__sg.save.stamps.includes('buivien')")
    page.locator("#album").click()
    page.get_by_role("button",name="Ảnh chụp").click()
    assert page.locator(".selfie-entry").count()==20
    page.wait_for_function("document.querySelector('.entry img')?.naturalWidth>300")
    page.locator(".close").click()
    for width,height in [(320,640),(390,844),(844,390),(1440,900)]:
        page.set_viewport_size({"width":width,"height":height})
        jump_to(page,"dinh");page.wait_for_timeout(120)
        assert page.evaluate("""()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),over=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
          return !over(r('.location'),r('#quest')) && !over(r('.location'),r('.hud-actions')) && !over(r('#map-banner'),r('.hud-actions'))}"""),(width,height)
        page.evaluate("__sg.world.x=__sg.world.start+106");page.locator("#ride-button").click()
        page.wait_for_timeout(110)
        assert page.evaluate("__sg.world.rideLeft>0 && __sg.world.vx>0")
        assert page.locator("#ride-button").bounding_box()["height"]<100
        assert not page.locator("#ride-status").count()
        page.evaluate("__sg.world.rideLeft=0;__sg.save.rideLeft=0")
    stamps=[m["id"] for m in route]
    assert len(stamps)==20
    continue_save(page,url,unlocked=4,mode="challenge",stamps=stamps[:-1]);page.locator("#map-open").click()
    assert page.get_by_role("button",name="Bờ hồ lúc xế chiều").is_disabled()
    continue_save(page,url,unlocked=4,stamps=stamps,photos=[]);page.locator("#map-open").click()
    page.get_by_role("button",name="Bờ hồ lúc xế chiều").click()
    play_lake(page,OUT)
    assert page.evaluate("__sg.save.finished")
    continue_save(page,url,stamps=stamps,atLake=True,lakeStep="question")
    page.get_by_role("button",name="Quá oke!",exact=True).click()
    page.reload(wait_until="networkidle");enter_street(page)
    page.wait_for_function("document.querySelector('.lake-stage')?.dataset.step==='reply'")
    assert page.locator(".lake-caption p").inner_text()=="Quá oke!"
    continue_save(page,url,stamps=stamps,atLake=True,lakeStep="complete",finished=False,photos=["lakeside#buoi-chieu"])
    page.get_by_role("button",name="Về trang chủ").click()
    assert page.get_by_role("button",name="Tiếp tục hành trình").is_visible()
    page.get_by_role("button",name="Xem album").click()
    page.wait_for_function("document.querySelector('#modal .entry img')?.naturalWidth===900")
    page.keyboard.press("Escape")
    assert page.locator(".sg-intro").is_visible()
    assert not errors,errors
    assert not missing,missing
    print(json.dumps({"maps":20,"stamps":len(stamps),"selfieSlots":20,"hudSizes":4,"endingReplies":2,"pageErrors":errors,"missingFiles":missing},ensure_ascii=False))
    (OUT/"qa-dia-diem.json").write_text(json.dumps({"maps":20,"hudSizes":4,"photoSlots":20,"endingReplies":2,"errors":errors,"missing":missing}))
    page.close()

if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch();run(browser);browser.close()
