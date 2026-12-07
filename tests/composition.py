"""Đối chiếu vị trí tương tác, lớp trang trí và khung ảnh ở 20 phố cùng trang kết."""
import sys
from io import BytesIO
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
from browser import OUT
from street_acceptance import continue_save

def snap(page):
    return Image.open(BytesIO(page.screenshot())).convert("RGB")

def check_camera(page):
    from base64 import b64decode
    from PIL import ImageChops, ImageStat
    frame=page.locator("dialog[open] .camera-frame canvas")
    def image():
        return Image.open(BytesIO(b64decode(frame.evaluate("c=>c.toDataURL().split(',')[1]")))).convert("RGB")
    page.evaluate("__sg.world.x=__sg.world.photoX")
    page.keyboard.press("c")
    frame.wait_for()
    pose=page.get_by_role("button",name="Đổi dáng chụp",exact=False)
    previous=image()
    for name in ("Vẫy tay","Thả tim","Tự nhiên"):
        pose.click()
        assert name in pose.get_attribute("aria-label")
        current=image()
        assert sum(ImageStat.Stat(ImageChops.difference(previous,current)).mean)>3
        previous=current
    for opposite in [False, True]:
        if opposite:page.get_by_role("button",name="Đổi bên").click()
        before=image()
        w,h=before.size
        x1,x2=(int(w*.79),int(w*.86)) if opposite else (int(w*.14),int(w*.21))
        y1,y2=int(h*.73),int(h*.90)
        region=before.crop((x1,y1,x2,y2))
        page.get_by_role("button",name="Căn sang phải").click()
        after=image()
        def error(dx):
            other=after.crop((x1+dx,y1,x2+dx,y2))
            return sum(ImageStat.Stat(ImageChops.difference(region,other)).mean)
        assert min(range(-17,18),key=error)>3,"Nhân vật phải nhích sang phải ở cả hai bên khung"
        page.get_by_role("button",name="Căn sang trái").click()
    page.get_by_role("button",name="Chụp ảnh",exact=True).click()
    page.wait_for_selector(".fresh-print")
    page.get_by_role("button",name="Cất ảnh",exact=True).wait_for()
    # Freeze the filing animation just before completion and measure against the visible camera.
    distance=page.evaluate("""async()=>{const p=document.querySelector('.fresh-print'),camera=document.querySelector('#camera');
      p.querySelector('[aria-label="Cất ảnh"]').click();const a=p.getAnimations().find(a=>a.effect.getTiming().duration===440);
      if(!a)throw Error('Không có hoạt ảnh cất ảnh');a.pause();a.currentTime=439;
      await new Promise(requestAnimationFrame);const r=p.getBoundingClientRect(),c=camera.getBoundingClientRect();
      const gap=Math.hypot(r.x+r.width/2-c.x-c.width/2,r.y+r.height/2-c.y-c.height/2);a.play();return gap;}""")
    assert distance<4,distance

def run(browser, url):
    pg=browser.new_page(viewport={"width":900,"height":540})
    pg.set_default_timeout(8500)
    continue_save(pg,url,camera=True,hero="Trang")
    help_toggle=pg.locator("#keys summary")
    assert not pg.locator("#keys").evaluate("e=>e.open")
    help_toggle.click()
    assert pg.locator("#keys .key-list").is_visible()
    help_toggle.press("Enter")
    assert not pg.locator("#keys").evaluate("e=>e.open")
    check_camera(pg)
    maps=pg.evaluate("__sg.itinerary.map(m=>m.site.id)")
    sheet=Image.new("RGB",(1000,700),"#192d32")
    drawer=ImageDraw.Draw(sheet)
    for i,place in enumerate(maps):
        pg.evaluate("id=>__sg.setLocation(id)",place)
        pg.wait_for_function("id=>document.querySelector('#stage').dataset.ready===id",arg=place)
        pg.evaluate("""()=>{const w=__sg.world;w.x=w.photoX;w.y=0;w.vx=0;w.grace=8}""")
        pg.wait_for_timeout(440)
        check=pg.evaluate("""()=>{const w=__sg.world,tag=document.querySelector('#context'),r=tag.getBoundingClientRect();
            return {shops:w.shopfronts.every(x=>w.clearFootprint(x,48)),type:tag.classList.contains('lens-hit'),
                label:tag.getAttribute('aria-label'),visibleText:tag.textContent,hitWidth:r.width,
                gap:document.querySelector('#ride-button').getBoundingClientRect().left-r.right,
                rowOffset:r.top+r.height/2-document.querySelector('#ride-button').getBoundingClientRect().top-document.querySelector('#ride-button').offsetHeight/2}}""")
        assert check["shops"] and check["type"] and check["visibleText"]=="[E] Selfie", (place,check)
        assert check["label"]=="Chụp selfie" and check["hitWidth"]>=44 and abs(check["gap"]-20)<=1 and abs(check["rowOffset"])<=1, (place,check)
        img=snap(pg).crop((80,256,820,533)).resize((248,101))
        x=(i%4)*250;y=(i//4)*140
        sheet.paste(img,(x,y+16));drawer.text((x+3,y+2),place,fill="#ffe3ac")
    sheet.save(OUT/"bo-cuc-20-pho.jpg",quality=92)
    for width,height in [(320,568),(844,390),(1280,720)]:
        pg.set_viewport_size({"width":width,"height":height})
        continue_save(pg,url,atLake=True,lakeStep="framing",lakeFilm=1,camera=True)
        pg.locator(".lake-shot canvas").wait_for()
        selector=pg.get_by_role("button",name="Đổi dáng chụp",exact=False)
        selector.focus()
        selector.press("Enter")
        assert "Vẫy tay" in selector.get_attribute("aria-label") and pg.locator(".lake-stage").get_attribute("data-step")=="framing"
        for step in ["framing","complete"]:
            if step=="complete":
                # Exercise the stored photo retrieval path separately from the live viewfinder.
                pg.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).click()
                pg.wait_for_function("__sg.save.photos.length>0")
                storage=pg.evaluate("JSON.parse(JSON.stringify(__sg.save))")
                storage["lakeStep"]="complete"; storage["atLake"]=True; storage["finished"]=False
                from street_acceptance import seed_on_next_load
                from browser import enter_street
                seed_on_next_load(pg,storage);pg.reload(wait_until="networkidle");enter_street(pg)
            pg.locator(".lake-stage.lake-ready").wait_for()
            pg.wait_for_timeout(280)
            geom=pg.evaluate("""()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),image=r('.lake-shot canvas'),caption=r('.lake-caption');
                const iw=Math.min(image.right,caption.right)-Math.max(image.left,caption.left);
                const ih=Math.min(image.bottom,caption.bottom)-Math.max(image.top,caption.top);
                return {visible:image.width>0&&image.height>0,aspect:image.width/image.height,overlap:iw>2&&ih>2,
                  within:image.top>=0&&image.left>=0&&image.bottom<=innerHeight+1&&image.right<=innerWidth+1};}""")
            assert geom["visible"] and geom["within"] and not geom["overlap"] and abs(geom["aspect"]-1.5)<.025,(width,height,step,geom)
            pg.screenshot(path=OUT/f"anh-ho-{step}-{width}.png")
    pg.close()
    print("Đạt khoảng trống và nhãn ở 20 phố, tỷ lệ ảnh nhóm và trang cảm ơn ở ba cỡ màn hình.")

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        run(browser,sys.argv[1])
        browser.close()
