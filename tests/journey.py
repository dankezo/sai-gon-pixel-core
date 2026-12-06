"""Chơi toàn tuyến bằng phím trình duyệt và đọc trạng thái để làm phép đo.

Không đổi tọa độ hoặc gọi bước mô phỏng. Bấm phím cho mọi lần nhảy, đổi
hướng, giằng túi, trả lời món ăn, xuống phố và đóng dấu.
"""

import json
from time import monotonic
from playwright.sync_api import sync_playwright
from browser import enter_street, URL, OUT, native_frame

DISHES = [
    "Đồ chua", "Cà phê", "Sườn nướng", "Nước cốt dừa", "Sả cây",
    "Vỉ than", "Trụng nhanh", "Bánh phở dẹt", "Miếng chanh", "Gập đôi bánh",
]


def close_modal(page):
    close = page.locator("dialog[open] .close")
    if close.count():
        close.click()
        # The browser queues the dialog close event, which releases any held key.
        page.evaluate("() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")


def drive(page, target):
    """Đọc vị trí rồi gửi phím qua Playwright, kể cả khi va xe hoặc mất đà."""
    chapter = page.evaluate("window.__sg.world.chapter")
    room = page.evaluate("window.__sg.world.mapId")
    previous = page.evaluate("window.__sg.world.resets")
    keys = set()
    deadline = monotonic() + 40
    start = monotonic()
    snapshot = {}
    retry_ledge=False
    try:
        while monotonic()<deadline:
            snapshot = page.evaluate("""([target,retry])=>{
                const w=window.__sg.world,near=w.near(), dx=target.x-w.x;
                let dir=Math.sign(dx); const high=target.y<0, ledge=target.kind==="secret";
                const forward=w.platforms.some(p=>p.y<w.y-2 && p.left-w.x>=-2 && p.left-w.x<24);
                const stuck=w.platforms.some(p=>p.style==="crate" && w.y>p.y &&
                    Math.abs(w.x-(dir>0?p.left-3:p.right+3))<4);
                const crate=w.platforms.filter(p=>p.style==="crate" && p.left<target.x).at(-1);
                const fromCrate=crate ? w.x-crate.left : 0;
                if(ledge && crate){
                    if(w.grounded && w.y===0 && fromCrate>33) retry=true;
                    if(fromCrate<14 && (w.y<=crate.y || fromCrate< -42))retry=false;
                    if(retry)dir=-1;
                }
                const backJump=ledge && retry && crate && w.y===0 && fromCrate>=35 && fromCrate<=74;
                const lead=w.rideLeft>0?18:0;
                const lift=ledge && dir>0 && crate && (
                    (w.y===0 && fromCrate>=-43-lead && fromCrate<=-21-lead) ||
                    (w.y===crate.y && fromCrate>=19 && fromCrate<=40) ||
                    (w.y===target.y+7 && fromCrate>=64 && fromCrate<=85));
                const picked=target.kind==="camera"?w.hasCamera:ledge?w.collectedSecrets.has(target.id):false;
                const dog=w.dogActive && Math.abs(w.x-w.dogX)<32 && !w.rideLeft;
                const gap=(w.chapter===2||w.chapter===4) && dir>0 && w.x>928 && w.x<954;
                return {retry,map:w.mapId,chapter:w.chapter,x:w.x,y:w.y,ground:w.grounded,dir,dx,near:near?.id,
                        done:target.kind==="position" ? Math.abs(dx)<5 :
                            picked || target.kind!=="edge" && near?.id===target.id && (!high || Math.abs(w.y-target.y)<3),
                        jump:w.grounded && (backJump||stuck||lift||dog||gap||(forward && !ledge)),resets:w.resets};
            }""",[target,retry_ledge])
            retry_ledge=snapshot["retry"]
            if snapshot["map"]!=room:
                assert target["kind"]=="edge",snapshot
                break
            if snapshot["done"]:
                break
            direction = snapshot["dir"]
            need = set()
            if direction!=0:
                need.add("ArrowRight" if direction>0 else "ArrowLeft")
            if snapshot["jump"] and "Space" in keys:
                page.keyboard.up("Space");keys.remove("Space")
            if snapshot["jump"] or ("Space" in keys and not snapshot["ground"]):
                need.add("Space")
            for key in keys-need: page.keyboard.up(key)
            for key in need-keys: page.keyboard.down(key)
            keys=need
            page.wait_for_timeout(28)
        else:
            raise AssertionError(f"Không tới {target} từ chương {chapter}: {snapshot}")
    finally:
        for key in keys: page.keyboard.up(key)
    return {"seconds":round(monotonic()-start,2),"resets":snapshot["resets"]-previous,
            "x":round(snapshot["x"],1),"y":round(snapshot["y"],1)}


def play(page):
    report = {}
    page.goto(URL,wait_until="networkidle")
    enter_street(page)
    page.wait_for_function("window.__sg?.world && !document.querySelector('dialog').open")
    route=page.evaluate("__sg.itinerary.map(m=>[m.chapter,m.site.id])")
    for index,(chapter,room) in enumerate(route):
        assert page.evaluate("__sg.world.mapId")==room
        spots=page.evaluate("window.__sg.world.spots")
        ordered=sorted((s for s in spots if s["kind"] not in ("exit","ride","selfie","job")),key=lambda s:s["x"])
        for spot in ordered:
            report[spot["id"]]=drive(page,spot)
            print(chapter+1,spot["id"],report[spot["id"]],flush=True)
            if spot["kind"] in ("stamp","bonus"):
                native_frame(page,f"site-{spot['id']}")
            if spot["kind"] not in ("secret","camera"):
                page.keyboard.press("e")
            if spot["kind"]=="food":
                dish=int(spot["id"].split("-")[-1])
                page.get_by_role("button",name=DISHES[chapter*2+dish],exact=True).click()
                page.get_by_role("button",name="Bỏ qua cảnh").click()
            page.wait_for_timeout(110)
            if page.get_by_text("Người con Sài thành",exact=True).is_visible():
                page.screenshot(path=OUT/"QA-chien-thang.png")
            close_modal(page)
            if spot["kind"] in ("food","secret","camera","stamp","bonus"):
                val=page.evaluate("window.__sg.save")
                assert (val["camera"] if spot["kind"]=="camera" else
                        spot["id"] in val[{"food":"foods","secret":"secrets","stamp":"stamps","bonus":"stamps"}[spot["kind"]]]),spot
        if index<len(route)-1:
            edge={"kind":"edge","id":"edge","x":page.evaluate("window.__sg.world.length"),"y":0}
            report[f"edge-{room}"]=drive(page,edge)
    page.locator("#map-open").click()
    page.get_by_role("button",name="Bờ hồ lúc xế chiều",exact=False).click()
    from lakeside import play_lake
    play_lake(page,OUT)
    return report


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={"width":1440,"height":900})
        page.set_default_timeout(5000)
        report=play(page)
        result=page.evaluate("window.__sg.save")
        assert page.locator("#stamp-count").text_content()=="20/20"
        city_seals=page.evaluate("__sg.itinerary.map(m=>m.site.id)")
        assert len(city_seals)==20 and set(city_seals)<=set(result["stamps"]) and len(result["foods"])==10,result
        assert len(result["secrets"])==10 and result["finished"],result
        page.reload(wait_until="networkidle")
        assert page.evaluate("window.__sg.save.finished")
        (OUT/"journey.json").write_text(json.dumps({"route":report,"save":result},ensure_ascii=False,indent=2),encoding="utf-8")
        browser.close()
