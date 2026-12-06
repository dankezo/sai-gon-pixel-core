"""Kiểm đúng góc nhìn bờ hồ, bóng người trên vải và lượt bỏ qua ở màn dọc."""
import base64
import json
import sys
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
from browser import OUT
from street_acceptance import continue_save

def picture(page):
    encoded=page.locator(".lake-canvas").evaluate("c=>c.toDataURL().split(',')[1]")
    return Image.open(BytesIO(base64.b64decode(encoded))).convert("RGB")

def check(page, url, viewport, reduced):
    resources=[]
    page.on("request", lambda req: resources.append(req.url))
    continue_save(page, url)
    seals=page.evaluate("__sg.itinerary.filter(m=>m.site.kind==='stamp').map(m=>m.site.id)")
    continue_save(page,url,stamps=seals,atLake=True,lakeStep="goodnight",motion=not reduced)
    page.get_by_role("button", name="Vào lều",exact=True).click()
    page.wait_for_function("document.querySelector('.lake-stage')?.dataset.step==='tent'")
    page.wait_for_timeout(180)
    before=picture(page)
    page.wait_for_timeout(1020)
    after=picture(page)
    # Bóng hành động nằm tại đúng cửa lều. Phần vải phía trên và mặt cát giữ vị trí.
    width,height=before.size
    cam=round(max(0,min(1000-width,146-width*.49)))
    dy=round((400-height)*.72)
    def movement(rect):
        x,y,right,bottom=rect
        box=(x-cam,y-dy,right-cam,bottom-dy)
        return sum(ImageStat.Stat(ImageChops.difference(before.crop(box), after.crop(box))).mean)/3
    sand=movement((147,361,185,377))
    cloth=movement((89,275,163,314))
    assert sand<.01 and ((cloth<.01) if reduced else (cloth>.12)), (viewport, sand,cloth)
    assert not any("lake-inside" in u or "lake-afterhours" in u for u in resources)
    external=[u for u in resources if u.startswith(("https:","http:")) and urlparse(u).netloc!=urlparse(url).netloc]
    assert not external,external
    page.screenshot(path=OUT/("bo-ho-"+("doc" if viewport[0]<viewport[1] else "ngang")+".png"))
    if reduced:
        page.touchscreen.tap(26,viewport[1]-90)
    else:
        page.wait_for_function("document.querySelector('.lake-stage')?.dataset.step==='certificate'")
    assert page.locator('.lake-stage').get_attribute("data-step")=="certificate"
    return {"khung":before.size,"chenhLechTrenCat":sand,"chenhLechTrenVai":round(cloth,3),"goiNgoai":len(external)}

if __name__=="__main__":
    with sync_playwright() as p:
        b=p.chromium.launch(); report={}
        for width,height,reduced in [(1280,720,False),(390,844,True)]:
            pg=b.new_page(viewport={"width":width,"height":height},has_touch=reduced)
            report[str(width)]=check(pg,sys.argv[1],(width,height),reduced)
            pg.close()
        b.close()
    (OUT/"qa-bo-ho.json").write_text(json.dumps(report,indent=2),encoding="utf8")
    print(json.dumps(report))
