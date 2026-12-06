"""Kiểm thử tuyến phố bằng phím thật. Chụp ảnh tại cùng vị trí cho hai bản build.

python -X utf8 tests/street_acceptance.py http://127.0.0.1:4173/?qa baseline
"""

from hashlib import sha256
from datetime import datetime, timezone
import json
import base64
import subprocess
from pathlib import Path
import sys
import shutil
from tempfile import TemporaryDirectory
from uuid import uuid4
from playwright.sync_api import sync_playwright

from browser import OUT

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/?qa"
LABEL = sys.argv[2] if len(sys.argv) > 2 else "release"


def state(page):
    return page.evaluate("""() => {
        const w=window.__sg.world;
        return {x:w.x,y:w.y,chapter:w.chapter,ground:w.grounded,ride:w.rideLeft,
                length:w.length,resets:w.resets,spots:w.spots,
                save:window.__sg.save,modal:document.querySelector('dialog').open}
    }""")


def visit(page, url):
    response = page.goto(url, wait_until="networkidle")
    assert response is None or response.ok, url
    page.wait_for_function("window.__sg?.world && !document.querySelector('dialog').open")
    page.wait_for_timeout(250)


def walk(page, target, direction=1):
    key = "ArrowRight" if direction > 0 else "ArrowLeft"
    page.keyboard.down(key)
    try:
        page.wait_for_function(
            "([pos,dir]) => dir*(window.__sg.world.x-pos)>=0",
            arg=[target, direction], polling="raf", timeout=6000)
    finally:
        page.keyboard.up(key)


def record_scene(page, label):
    positions = []
    for x in (116, 220, 315):
        if x > 116:
            walk(page, x)
        page.wait_for_timeout(250)
        p = state(page)
        name = f"QA-{label}-Dinh-{x}.png"
        page.screenshot(path=OUT/name)
        positions.append({"x":round(p["x"], 2), "y":round(p["y"], 2), "file":name})
    return positions


def baseline(page):
    # Bản gốc phải chứng minh các thiếu sót mà nghiệm thu sau sửa sẽ kiểm lại.
    walk(page, 220, -1)
    page.keyboard.press("p")
    page.wait_for_function("window.__sg.save.photos.includes('dinh')")
    photo_without_pickup = state(page)["save"]["photos"]
    page.evaluate("window.__sg.setChapter(2)")
    walk(page, 552)
    page.keyboard.press("e")
    remaining = state(page)["ride"]
    assert 11 < remaining <= 12, remaining
    return {"photosWithoutPickup": photo_without_pickup, "initialRideSeconds":remaining}


def inspect_old_save(browser, url):
    page = browser.new_page()
    old = dict(version=1, chapter=1, unlocked=1, x=340, hero="Trang",
               stamps=["dinh"], photos=["dinh"], foods=["food-0-0"],
               secrets=["secret-0-0"], sound=False, started=True)
    page.goto(url)
    page.evaluate("""async old => {
        const db = await new Promise((res,rej)=>{
            const req=indexedDB.open('sgpix.photos',1);
            req.onupgradeneeded=()=>req.result.createObjectStore('images');
            req.onsuccess=()=>res(req.result); req.onerror=()=>rej(req.error);
        });
        const canvas=document.createElement('canvas'); canvas.width=17; canvas.height=9;
        const g=canvas.getContext('2d'); g.fillStyle='#edac48'; g.fillRect(0,0,17,9);
        const photo = await new Promise(res=>canvas.toBlob(res));
        await new Promise((res,rej)=>{
            const tx=db.transaction('images','readwrite'); tx.objectStore('images').put(photo,'dinh');
            tx.oncomplete=res; tx.onerror=()=>rej(tx.error);
        });
        db.close();
        localStorage.setItem('sgpix.postcards.v1', JSON.stringify(old));
    }""", old)
    seed_on_next_load(page,old)
    page.reload(wait_until="networkidle")
    p = state(page)
    for field in ("chapter","unlocked","stamps","photos","foods","secrets","hero"):
        assert p["save"][field] == old[field], (field, p["save"])
    page.locator("#album").click()
    page.get_by_role("button", name="Ảnh chụp").click()
    page.wait_for_function("document.querySelector('.entry img')?.naturalWidth===17")
    page.screenshot(path=OUT/f"QA-{LABEL}-album-cu.png")
    page.close()
    return {"hero":p["save"]["hero"], "oldPhotoWidth":17, "oldStamp":p["save"]["stamps"]}


def continue_save(page, url, **overrides):
    # Reproduce a returning player's checkpoint using the public save contract.
    visit(page,url)
    save = dict(version=1, started=True, chapter=0, unlocked=0, x=116,
                stamps=[], foods=[], secrets=[], photos=[], hero="Dũng")
    save.update(overrides)
    seed_on_next_load(page,save)
    page.reload(wait_until="networkidle")
    page.wait_for_function("window.__sg?.world && !document.querySelector('dialog').open")
    return state(page)


def seed_on_next_load(page, save):
    # Install after pagehide has saved the leaving session, before the next app loads.
    token="qa-save-"+uuid4().hex
    page.add_init_script(f"""if (!sessionStorage.getItem('{token}')) {{
        localStorage.setItem('sgpix.postcards.v1', JSON.stringify({json.dumps(save)}));
        sessionStorage.setItem('{token}','used');
    }}""")


def leave_at_edge(page, next_chapter):
    start = state(page)
    key = "ArrowRight" if next_chapter>start["chapter"] else "ArrowLeft"
    page.keyboard.down(key)
    try:
        page.wait_for_function("chapter => window.__sg.world.chapter===chapter",
                               arg=next_chapter, timeout=6000)
    finally:
        page.keyboard.up(key)
    end = state(page)
    assert not end["modal"], "Qua mép phố mở một hộp thoại chặn"
    return end


def crossing(browser, url):
    page = browser.new_page()
    first = continue_save(page,url, x=2150, stamps=["dinh","ducba"])
    second = leave_at_edge(page,1)
    assert second["save"]["stamps"]==first["save"]["stamps"]
    assert second["save"]["unlocked"] >= 1
    back = leave_at_edge(page,0)
    assert back["save"]["stamps"]==first["save"]["stamps"]
    assert back["x"] > back["length"]-180, "Đi ngược mép phố phải trở về đầu nối"
    leave_at_edge(page,1)
    page.locator("#album").click()
    page.get_by_role("button",name="Bản đồ",exact=False).click()
    rows=page.locator(".row-btn")
    assert rows.count()==5
    assert rows.nth(0).is_enabled() and rows.nth(1).is_enabled()
    assert rows.nth(2).is_disabled()
    assert "2/3" in rows.first.inner_text()
    seals=rows.locator("canvas.route-seal").evaluate_all("icons=>icons.map(c=>c.toDataURL())")
    assert len(seals)==len(set(seals))==5
    page.screenshot(path=OUT/"QA-so-dau.png")
    rows.first.click()
    page.get_by_role("button",name="Đến chương này").click()
    album_back=state(page)
    assert album_back["chapter"]==0 and album_back["x"]<120
    assert album_back["save"]["stamps"]==first["save"]["stamps"]
    page.close()
    return {"startedAt":first["x"], "entered":second["chapter"], "reverseX":back["x"],
            "stampsAfterReturn":back["save"]["stamps"],"bookReturnX":album_back["x"],
            "mapSealCount":len(set(seals))}


def pick_up_camera(page):
    before = state(page)
    assert not before["save"].get("camera")
    if before["x"] < 206:
        walk(page,206)
    page.keyboard.press("p")
    page.wait_for_timeout(140)
    assert not page.locator("#selfie-preview").is_visible()
    assert not state(page)["save"]["photos"]
    walk(page,365)
    page.keyboard.down("ArrowRight")
    page.keyboard.down("Space")
    try:
        page.wait_for_function("window.__sg.world.x>=395",polling="raf",timeout=2500)
    finally:
        page.keyboard.up("Space")
        page.keyboard.up("ArrowRight")
    page.wait_for_function("window.__sg.world.grounded && window.__sg.world.y<0")
    assert page.evaluate("window.__sg.world.near()?.kind") == "camera", state(page)
    page.keyboard.press("e")
    page.wait_for_function("window.__sg.save.camera===true")
    dismiss(page)


def dismiss(page):
    button=page.locator("dialog[open] .close")
    if button.count():
        button.click()


def photo_session(page, capture_name):
    page.locator("#camera").click()
    preview=page.locator("#selfie-preview")
    preview.wait_for(state="visible")
    rect=preview.bounding_box()
    assert rect and rect["width"]>100 and rect["height"]>100
    if capture_name in ("Dung-doc","Trang-ngang"):
        clip=preview.evaluate("""async c=>{
            const stream=c.captureStream(24);
            const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9'});
            const chunks=[];
            const stopped=new Promise(resolve=>{
                recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
                recorder.onstop=()=>{
                    stream.getTracks().forEach(track=>track.stop());
                    const reader=new FileReader();
                    reader.onload=()=>resolve(reader.result.split(',')[1]);
                    reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));
                };
            });
            recorder.start();
            await new Promise(r=>setTimeout(r,5500));
            recorder.stop(); return await stopped;
        }""")
        with TemporaryDirectory() as temp:
            webm=Path(temp)/"selfie.webm"
            webm.write_bytes(base64.b64decode(clip))
            subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(webm),
                            "-c:v","libx264","-pix_fmt","yuv420p","-crf","14","-movflags","+faststart",
                            str(OUT/f"QA-{capture_name}-selfie.mp4")],check=True)
    breath=preview.evaluate("c=>c.toDataURL()")
    page.wait_for_timeout(850)
    animated=breath!=preview.evaluate("c=>c.toDataURL()")
    assert animated, "Khung ngắm đứng yên trong 850 ms"
    x,y=rect["x"]+rect["width"]*.45,rect["y"]+rect["height"]*.45
    page.mouse.move(x,y); page.mouse.down()
    page.mouse.move(x+rect["width"]*.19,y-rect["height"]*.12,steps=8); page.mouse.up()
    page.screenshot(path=OUT/f"QA-{capture_name}-khung-ngam.png")
    preview.screenshot(path=OUT/f"QA-{capture_name}-anh.png")
    page.get_by_role("button",name="Chụp ảnh",exact=True).click()
    page.wait_for_function("window.__sg.save.photos.length>0 && !document.querySelector('dialog').open")
    return {"previewSize":[rect["width"],rect["height"]],"motion":animated,
            "photos":state(page)["save"]["photos"]}


def selfie(browser,url):
    page=browser.new_page(viewport={"width":390,"height":844},has_touch=True,device_scale_factor=2)
    visit(page,url)
    pick_up_camera(page)
    dung=photo_session(page,"Dung-doc")
    page.locator("#pause").click()
    page.get_by_role("button",name="Đổi nhân vật").click()
    page.get_by_role("button",name="Trang",exact=False).click()
    page.set_viewport_size({"width":844,"height":390})
    trang=photo_session(page,"Trang-ngang")
    page.reload(wait_until="networkidle")
    saved=state(page)["save"]
    assert saved["camera"] and saved["hero"]=="Trang" and saved["photos"]
    page.close()
    return {"Dũng":dung,"Trang":trang}


def wall_time(ms):
    return datetime.fromtimestamp(ms/1000,tz=timezone.utc)


def refuel(browser,url):
    context=browser.new_context()
    page=context.new_page()
    now_ms=1851926400000
    page.clock.set_fixed_time(wall_time(now_ms))
    continue_save(page,url,x=568)
    page.keyboard.press("e")
    active=state(page)["ride"]
    assert 19.7 < active <= 20, active
    page.wait_for_function("window.__sg.world.rideLeft <= 0 && window.__sg.save.fuelReadyAt>0",
                           timeout=26000)
    ready=state(page)["save"]["fuelReadyAt"]
    assert ready-now_ms==60_000, (now_ms,ready)
    page.clock.set_fixed_time(wall_time(now_ms+15_000))
    page.locator("#album").click()
    assert page.evaluate("window.__sg.world.fuelWait()")==45
    # Close every tab from the origin, then resume using its persisted real save.
    page.close()
    resumed=context.new_page()
    resumed.clock.set_fixed_time(wall_time(now_ms+45_000))
    visit(resumed,url)
    assert resumed.evaluate("window.__sg.world.fuelWait()")==15
    resumed.keyboard.press("e")
    assert state(resumed)["ride"]==0
    resumed.reload(wait_until="networkidle")
    resumed.clock.set_fixed_time(wall_time(ready-1))
    resumed.keyboard.press("e")
    assert state(resumed)["ride"]==0
    resumed.clock.set_fixed_time(wall_time(ready))
    resumed.keyboard.press("e")
    assert state(resumed)["ride"]>19
    context.close()
    return {"rideStartedSeconds":active,"cooldownMs":ready-now_ms,
            "remainingAfterReopenSeconds":15,"blockedOneMsBefore":True,"availableAtDeadline":True}


def portable(browser):
    dist=Path(__file__).resolve().parents[1]/"dist"
    with TemporaryDirectory() as temp:
        html=Path(temp)/"Sài Gòn.html"
        shutil.copyfile(dist/"choi-ngay.html",html)
        url=html.as_uri()+"?qa"
        context=browser.new_context(offline=True)
        page=context.new_page()
        external=[]
        failures=[]
        page.on("request",lambda req: external.append(req.url) if
                req.url.startswith(("http:","https:")) or
                (req.url.startswith("file:") and req.url.split("?")[0]!=html.as_uri()) else None)
        page.on("pageerror",lambda err:failures.append(str(err)))
        visit(page,url)
        pick_up_camera(page)
        photo_session(page,"ngoai-tuyen")
        for ch in range(5):
            page.evaluate("ch=>window.__sg.setChapter(ch)",ch)
            page.keyboard.down("ArrowRight"); page.wait_for_timeout(230); page.keyboard.up("ArrowRight")
            assert state(page)["chapter"]==ch
            assert state(page)["x"]>120
        assert not external and not failures,(external,failures)
        context.close()
        return {"bytes":html.stat().st_size, "chapters":5, "externalRequests":external, "errors":failures}


def thief(browser,url):
    page=browser.new_page(viewport={"width":1024,"height":640})
    ledger={}
    for outcome in ("trống túi","giữ túi","mất dấu"):
        carried=[] if outcome=="trống túi" else ["dinh"]
        continue_save(page,url,chapter=3,unlocked=3,x=1210,stamps=carried)
        page.keyboard.down("ArrowRight")
        try:
            page.wait_for_function("window.__sg.world.struggle!==null", timeout=3500,polling="raf")
        finally:
            page.keyboard.up("ArrowRight")
        if outcome=="giữ túi":
            page.screenshot(path=OUT/"QA-ke-trom.png")
            for _ in range(12):
                direction=page.evaluate("window.__sg.world.struggle?.next ?? 0")
                if not direction: break
                key="ArrowLeft" if direction<0 else "ArrowRight"
                page.keyboard.down(key)
                page.wait_for_timeout(60)
                page.keyboard.up(key)
        page.wait_for_function("!window.__sg.world.struggle", timeout=7500)
        page.wait_for_timeout(45)
        result=state(page)
        if outcome=="giữ túi":
            assert result["save"]["stamps"]==["dinh"]
        else:
            assert result["save"]["stamps"]==[]
        if outcome=="trống túi":
            assert 2.6 < page.evaluate("window.__sg.world.delayLeft") <=5
        ledger[outcome]=result["save"]["stamps"]
    # Return to the original landmark and recover a stolen stamp via its own interaction.
    page.locator("#album").click()
    page.get_by_role("button",name="Bản đồ",exact=False).click()
    page.locator(".row-btn").first.click()
    page.get_by_role("button",name="Đến chương này").click()
    walk(page,206)
    page.keyboard.press("e")
    page.wait_for_function("window.__sg.save.stamps.includes('dinh')")
    page.close()
    return ledger


def ending(browser,url):
    main=["dinh","ducba","buudien","nhahat","nguyenhue","benthanh","bitexco","bason","landmark81","binhtay","thienhau","nharong"]
    page=browser.new_page()
    continue_save(page,url,chapter=4,unlocked=4,x=2262,stamps=main[1:])
    page.keyboard.down("ArrowRight"); page.wait_for_timeout(600); page.keyboard.up("ArrowRight")
    incomplete=state(page)
    assert incomplete["x"] >= incomplete["length"]-15
    assert not incomplete["modal"] and not incomplete["save"]["finished"]
    page.locator("#album").click()
    page.get_by_role("button",name="Bản đồ",exact=False).click()
    page.locator(".row-btn").first.click()
    page.get_by_role("button",name="Đến chương này").click()
    walk(page,206)
    page.keyboard.press("e")
    page.get_by_text("Người con Sài thành", exact=True).wait_for()
    page.screenshot(path=OUT/"QA-du-dau.png")
    dismiss(page)
    page.keyboard.press("e")
    page.wait_for_timeout(100)
    assert not page.get_by_text("Người con Sài thành",exact=True).is_visible()
    page.reload(wait_until="networkidle")
    actual=state(page)["save"]
    assert actual["finished"] and set(actual["stamps"])==set(main)
    page.close()
    return {"lastStreetIncomplete":11,"restoredStamps":len(actual["stamps"]),
            "bonusRequired":False,"replayedCertificate":False}


def street_tasks(browser,url):
    from journey import drive
    page=browser.new_page()
    continue_save(page,url,chapter=2,unlocked=2,x=568)
    page.keyboard.press("e")
    assert state(page)["ride"]>19
    bridge=next(s for s in state(page)["spots"] if s["id"]=="bason")
    drive(page,bridge)
    drive(page,{"id":"lamps-finish","kind":"position","x":1495,"y":0})
    assert "river-lamps" in state(page)["save"]["challenges"]
    continue_save(page,url,chapter=4,unlocked=4,x=222,camera=True)
    page.locator("#camera").click()
    page.get_by_role("button",name="Chụp ảnh",exact=True).click()
    page.wait_for_function("window.__sg.save.photos.length===1")
    assert "roof-photo" not in state(page)["save"]["challenges"]
    photo_session(page,"Nha-Rong")
    assert "roof-photo" in state(page)["save"]["challenges"]
    page.close()
    return {"riverLamps":3,"unframedPhotoAward":False,"framedPhotoAward":True}


def run():
    report = {"label": LABEL, "url": URL}
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width":1440,"height":900})
        visit(page,URL)
        script = page.locator("script[type=module]").first.get_attribute("src")
        if script:
            from urllib.parse import urljoin
            report["bundleSha256"] = sha256(page.request.get(urljoin(URL,script)).body()).hexdigest()
        report["scene"] = record_scene(page,LABEL)
        if LABEL=="baseline":
            report["oldBehaviour"] = baseline(page)
        else:
            report["freeCrossing"] = crossing(browser,URL)
            report["selfie"] = selfie(browser,URL)
            report["refuel"] = refuel(browser,URL)
            report["thief"] = thief(browser,URL)
            report["ending"] = ending(browser,URL)
            report["streetTasks"] = street_tasks(browser,URL)
            report["portable"] = portable(browser)
        report["migration"] = inspect_old_save(browser,URL)
        browser.close()
    (OUT/f"QA-{LABEL}.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))


if __name__=="__main__":
    run()
