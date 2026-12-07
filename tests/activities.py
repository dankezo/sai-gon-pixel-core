"""Chơi bằng bàn phím và cảm ứng. Kiểm tra cả đối thoại, từ chối và nhận nhiệm vụ."""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import OUT, enter_street
from street_acceptance import continue_save

def press_control(pg, label, touch=False):
    b=pg.locator(".activity").get_by_role("button",name=label,exact=True)
    b.tap() if touch else b.click()

def approach(pg, id, touch=False):
    pg.wait_for_function("document.querySelector('#stage').dataset.ready===__sg.world.mapId")
    pg.evaluate("""id=>{const w=__sg.world;w.x=w.spots.find(s=>s.id===id).x;w.y=0;}""",id)
    if touch:
        pg.locator("#context").tap()
    else:pg.keyboard.press("e")
    pg.locator('.activity[data-state="talk"]').wait_for()

def job(pg,id,touch=False):
    approach(pg,id,touch)
    start(pg,touch)

def start(pg,touch=False):
    pg.locator('.activity[data-state="talk"]').wait_for()
    assert not pg.locator(".activity-scene").is_visible()
    assert pg.locator(".chat-words strong").inner_text() not in ("Dũng","Trang")
    press_control(pg,"Tiếp",touch)
    assert pg.locator(".chat-words strong").inner_text() in ("Dũng","Trang")
    press_control(pg,"Tiếp",touch)
    pg.locator(".chat-choices button").nth(1).tap() if touch else pg.locator(".chat-choices button").nth(1).click()
    pg.locator(".talk-primary").tap() if touch else pg.locator(".talk-primary").click()
    pg.wait_for_selector('.activity[data-state="playing"]')

def done(pg,touch=False):
    pg.locator('.activity[data-state="won"]').wait_for()
    press_control(pg,"Xong",touch)

def rhythm(pg, guitar, touch=False):
    if touch:
        bounds = pg.locator(".activity-controls button").evaluate_all("""buttons => buttons.map(b => {
            const {x,y,right,bottom,width,height} = b.getBoundingClientRect();
            return [x,y,right,bottom,width,height];
        })""")
        width, height = pg.evaluate("[innerWidth,innerHeight]")
        assert len(bounds) == 4
        for i, (x,y,right,bottom,w,h) in enumerate(bounds):
            assert 0 <= x < right <= width and 0 <= y < bottom <= height and min(w,h) >= 44, bounds
            assert not i or (bounds[i-1][2] < x and bounds[i-1][1] == y), bounds
    # Observe the note heads on the rendered canvas as they arrive at the judgement line.
    keys=["1","2","3","4"] if guitar else ["ArrowLeft","ArrowDown","ArrowUp","ArrowRight"]
    pg.evaluate("""guitar=>{window.beatHits=[];const c=document.querySelector('.activity canvas'),ctx=c.getContext('2d');
        const colours=[[135,235,206],[255,201,124],[243,154,187],[168,185,255]],prev=[0,0,0,0];
        window.beatTimer=setInterval(()=>{if(!c.isConnected){clearInterval(beatTimer);return;}
          for(let i=0;i<4;i++){const x=guitar?153:210+i*65+6,y=guitar?68+i*44-5:211;
            const p=ctx.getImageData(x,y,1,1).data;
            const ok=colours[i].every((a,k)=>Math.abs(p[k]-a)<6);
            if(ok&&!prev[i])window.beatHits.push(i);prev[i]=ok;}
        },12); }""",guitar)
    for i in range(26):
        pg.wait_for_function("window.beatHits.length || document.querySelector('.activity')?.dataset.state!=='playing'", timeout=5000)
        if pg.locator(".activity").get_attribute("data-state")!="playing":break
        key=pg.evaluate("beatHits.shift()")
        if key is not None:
            if touch:press_control(pg,("Dây "+str(key+1)) if guitar else ("Hướng "+["←","↓","↑","→"][key]),True)
            else:pg.keyboard.press(keys[key])
    pg.evaluate("clearInterval(beatTimer)")
    done(pg,touch)

def fish(pg,touch=False):
    # Read the visible needle angle. Press only while it crosses the centre of the green arc.
    for _ in range(18):
        if pg.locator(".activity").get_attribute("data-state")=="won":break
        pg.wait_for_function("""()=>{const c=document.querySelector('.activity canvas');if(!c)return false;
          const g=c.getContext('2d');for(let x=345;x<=364;x+=2){
          const p=g.getImageData(x,168,1,1).data;if(p[0]>242&&p[1]>203&&p[2]<191)return true;}return false;}""",timeout=4000)
        (press_control(pg,"Kéo cần",True) if touch else pg.keyboard.press("Space"));pg.wait_for_timeout(400)
    done(pg,touch)

def run(browser,url):
    pg=browser.new_page(viewport={"width":1200,"height":720})
    errors=[];pg.on("pageerror",lambda e:errors.append(str(e)))
    pg.goto(url,wait_until="networkidle")
    pg.locator("#scene-load").wait_for(state="hidden")
    assert not pg.get_by_role("button",name="Cần gạt",exact=True).count()
    pg.screenshot(path=OUT/"mo-dau-sai-gon.png")
    pg.get_by_role("button",name="Khám phá",exact=True).focus()
    pg.keyboard.press("ArrowRight")
    assert pg.get_by_role("button",name="Phiêu lưu",exact=True).get_attribute("aria-pressed")=="true"

    enter_street(pg)
    pg.keyboard.press("m")
    assert pg.get_by_role("button",name="Bờ hồ lúc xế chiều").is_disabled()
    pg.keyboard.press("Escape")
    pg.evaluate("__sg.world.x=__sg.world.length-15");pg.keyboard.down("ArrowRight");pg.wait_for_timeout(220);pg.keyboard.up("ArrowRight")
    assert pg.evaluate("__sg.world.mapId")== "dinh"
    pg.keyboard.press("r");assert pg.evaluate("__sg.world.rideLeft>9")
    pg.keyboard.press("q")
    continue_save(pg,url,chapter=0,camera=True,mode="challenge",film=1,stamps=["dinh"],foods=["food-0-0"],challenges=["camera-step"])
    pg.evaluate("__sg.world.x=__sg.world.photoX");pg.keyboard.press("c")
    pg.get_by_role("button",name="Căn sang phải").click()
    pg.get_by_role("button",name="Chụp ảnh",exact=True).click()
    pg.wait_for_function("__sg.save.film===0 && __sg.save.viewpoints.includes('dinh')")
    pg.locator(".fresh-print canvas").wait_for();pg.wait_for_timeout(650)
    pg.screenshot(path=OUT/"anh-moi-chup-lon.png")
    pg.keyboard.press("c");assert not pg.locator("dialog[open]").count()
    pg.evaluate("__sg.world.x=__sg.location.site.x");pg.keyboard.press("e")
    assert pg.evaluate("__sg.save.film")==0
    pg.get_by_role("button",name="Đi tiếp",exact=True).click();assert pg.evaluate("__sg.save.film")==6
    pg.evaluate("__sg.world.x=__sg.world.length-15");pg.keyboard.down("ArrowRight")
    pg.wait_for_function("__sg.world.mapId==='ducba'");pg.keyboard.up("ArrowRight")
    pg.evaluate("__sg.setLocation('duongsach')");approach(pg,"cat")
    pg.wait_for_timeout(300);pg.screenshot(path=OUT/"ba-sau-duong-sach.png")
    press_control(pg,"Để lát nữa");assert not pg.locator(".activity").count()
    assert "cat" not in pg.evaluate("__sg.save.jobs")
    pg.evaluate("window.nativeRandom=Math.random;Math.random=()=>0.01")
    job(pg,"cat")
    assert pg.locator(".cat-spot").nth(1).is_disabled()
    pg.wait_for_timeout(360)
    pg.screenshot(path=OUT/"muop-nup-trong-gio.png")
    pg.wait_for_selector('.activity[data-round-phase="shuffle"]')
    pg.wait_for_selector('.activity[data-round-phase="pick"]')
    pg.keyboard.press("2")
    assert "cat" in pg.evaluate("__sg.save.jobs")
    pg.evaluate("Math.random=window.nativeRandom")
    done(pg)
    cat_x = pg.evaluate("__sg.world.spots.find(s=>s.kind==='pet').x")
    def stroke():
        pg.keyboard.press("e")
        pg.wait_for_timeout(80)
    pg.evaluate("x=>__sg.world.x=x",cat_x)
    stroke();stroke()
    assert not pg.locator("#stage[data-disco]").count()
    pg.evaluate("x=>__sg.world.x=x+70",cat_x)
    pg.wait_for_timeout(120)
    pg.evaluate("x=>__sg.world.x=x",cat_x)
    stroke();stroke()
    assert not pg.locator("#stage[data-disco]").count()
    stroke()
    assert not pg.locator("#stage[data-disco]").count()
    assert pg.locator(".cat-speech").inner_text()=="Rừ rừ…"
    stroke()
    pg.wait_for_selector("#stage[data-disco=muop]")
    assert not pg.locator("dialog[open]").count()
    before = pg.evaluate("__sg.world.x")
    pg.keyboard.down("ArrowRight"); pg.wait_for_timeout(320); pg.keyboard.up("ArrowRight")
    assert pg.evaluate("__sg.world.x") > before + 10
    pg.keyboard.press("Space"); pg.wait_for_function("!__sg.world.grounded")
    pg.wait_for_timeout(2350)
    pg.screenshot(path=OUT/"muop-vu-tru.png")
    pg.wait_for_selector("#stage[data-disco]",state="detached",timeout=9500)
    pg.evaluate("__sg.setLocation('binhtay')");job(pg,"bin")
    pg.keyboard.press("Space");pg.get_by_role("button",name="Rời trò chơi").click()
    assert "bin" not in pg.evaluate("__sg.save.jobs")
    job(pg,"bin")
    for _ in range(3):pg.keyboard.press("Space")
    progress=pg.locator(".activity-meter i")
    before=progress.evaluate("e=>parseInt(e.style.width)")
    pg.wait_for_timeout(580)
    assert progress.evaluate("e=>parseInt(e.style.width)") < before
    for i in range(20):
        if pg.locator(".activity").get_attribute("data-state")=="won":break
        pg.get_by_role("button",name="Nâng thùng",exact=True).click()
        if i==5:pg.screenshot(path=OUT/"dung-thung-binh-tay.png")
    done(pg)
    pg.evaluate("__sg.setLocation('buivien')");job(pg,"dance")
    pg.wait_for_timeout(900);pg.screenshot(path=OUT/"san-nhay-bui-vien.png")
    rhythm(pg,False)
    assert sorted(pg.evaluate("__sg.save.jobs"))==["bin","cat","dance"]
    continue_save(pg,url,mode="explore")
    pg.keyboard.press("m")
    pg.get_by_role("button",name="Bờ hồ lúc xế chiều").click()
    pg.get_by_role("button",name="Tiếp",exact=True).click()
    pg.get_by_role("button",name="Ra bờ cát",exact=True).click()
    assert pg.locator(".lake-stage").get_attribute("data-step")=="friends"
    assert not pg.get_by_role("button",name="Đi tới máy ảnh",exact=True).is_visible()
    pg.get_by_role("button",name="Bốn dây chiều hồ").click()
    start(pg);pg.wait_for_timeout(850);pg.screenshot(path=OUT/"choi-dan-voi-mi.png");rhythm(pg,True)
    assert not pg.get_by_role("button",name="Đi tới máy ảnh",exact=True).is_visible()
    street=pg.evaluate("__sg.world.mapId")
    pg.get_by_role("button",name="‹ Về phố",exact=True).click()
    pg.wait_for_function("id=>!__sg.save.atLake && document.querySelector('#stage').dataset.ready===id",arg=street)
    pg.reload(wait_until="networkidle");enter_street(pg)
    pg.keyboard.press("m")
    pg.get_by_role("button",name="Bờ hồ lúc xế chiều").click()
    pg.locator(".lake-ready[data-step=friends]").wait_for()
    assert pg.evaluate("__sg.save.jobs.includes('guitar') && !__sg.save.jobs.includes('fish')")
    pg.get_by_role("button",name="Câu cá với Trích").click()
    start(pg)
    pg.wait_for_timeout(360);pg.screenshot(path=OUT/"cau-ca-voi-trich.png");fish(pg)
    assert pg.evaluate("__sg.save.fishCaught===3 && ['fish','guitar'].every(id=>__sg.save.jobs.includes(id))")
    from lakeside import reach_photo_group
    reach_photo_group(pg)
    pg.get_by_role("button",name="Chụp ảnh cả nhóm").click()
    pg.locator(".lake-stage[data-step=hammock]").wait_for()
    assert pg.evaluate("__sg.save.lakeFilm===0")
    assert not errors,errors
    pg.close()
    print("Đạt hai chế độ, điều kiện mở phố, gọi xe, cuộn phim, bản in và cả năm trò nhỏ.",flush=True)
def phone(browser,url):
    pg=browser.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,device_scale_factor=1)
    pg.set_default_timeout(8000)
    continue_save(pg,url,mode="explore",hero="Trang")
    for place,activity in [("duongsach","cat"),("binhtay","bin"),("buivien","dance")]:
        pg.evaluate("id=>__sg.setLocation(id)",place)
        if activity=="cat":pg.evaluate("window.nativeRandom=Math.random;Math.random=()=>0.01")
        approach(pg,activity,True)
        if activity=="dance":pg.wait_for_timeout(310);pg.screenshot(path=OUT/"thoai-vy-dien-thoai.png")
        start(pg,True)
        if activity=="dance":rhythm(pg,False,True);continue
        if activity=="cat":
            press_control(pg,"Ô giữa",True)
            pg.evaluate("Math.random=window.nativeRandom")
        else:
            for _ in range(20):
                if pg.locator(".activity").get_attribute("data-state")=="won":break
                press_control(pg,"Nâng thùng",True)
        done(pg,True)
        if activity=="cat":
            pg.evaluate("__sg.world.x=__sg.world.spots.find(s=>s.kind==='pet').x")
            pet=pg.locator("#context").filter(has_text="Vuốt")
            for _ in range(4): pet.tap()
            pg.wait_for_selector("#stage[data-disco=muop]")
            assert not pg.locator("dialog[open]").count()
            pg.locator('#touch [data-key="jump"]').tap()
            pg.wait_for_function("!__sg.world.grounded")
            pg.wait_for_timeout(2600)
            pg.screenshot(path=OUT/"muop-disco-cam-ung.png")
            pg.locator("#map-open").tap()
            pg.wait_for_selector("#stage[data-disco]",state="detached")
            pg.locator("dialog[open] .close").tap()
    continue_save(pg,url,mode="explore",finished=True,atLake=True,lakeStep="roam",fishCaught=1,photos=["lakeside#buoi-chieu"])
    for i,title in enumerate(("Bốn dây chiều hồ","Câu cá với Trích")):
        pg.set_viewport_size({"width":740,"height":320} if i==0 else {"width":390,"height":844})
        pg.get_by_role("button",name=title,exact=True).tap()
        pg.locator('.activity[data-state="talk"]').wait_for()
        if i:assert "1 con" in pg.locator(".chat-words p").inner_text()
        start(pg,True)
        if i:fish(pg,True)
        else:rhythm(pg,True,True)
    assert pg.evaluate("__sg.save.fishCaught===3")
    pg.close();print("Đạt năm trò trên màn hình cảm ứng, đổi lượt thoại, hẹn quay lại và nối giỏ cá đang câu.",flush=True)

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch();run(browser,sys.argv[1]);phone(browser,sys.argv[1]);browser.close()
