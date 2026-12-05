"""Đi từng bước vật lý qua bản production, dùng phím thật tại điểm tương tác."""

import json
from playwright.sync_api import sync_playwright
from browser import URL, OUT, native_frame, select_character

WALK = """target => {
    const w = window.__sg.world, originalResets=w.resets;
    let crossed=false;
    for(let tick=0;tick<12000;tick++){
        if(Math.abs(w.x-target.x)<=3 && w.grounded && Math.abs(w.y-target.y)<=3) return {ticks:tick, resets:w.resets-originalResets};
        const dir = Math.abs(w.x-target.x)>1 ? Math.sign(target.x-w.x) : 0;
        const gap = w.chapter===2 || w.chapter===4;
        const ledge=target.kind==="secret";
        const offX=target.x-w.x;
        const lead=w.rideLeft>0 ? 18 : 0;
        const lift=ledge && dir===1 && ((w.y===0 && offX>=127+lead && offX<=140+lead) || (w.y===-23 && offX>=65 && offX<=78));
        const blocked=w.platforms.some(p=>p.style==="crate" && w.y>p.y && Math.abs(w.x-(dir>0?p.left-3:p.right+3))<3);
        const jump = w.grounded && (blocked || lift || (gap && ((dir===1 && w.x>=937 && w.x<950) || (dir===-1 && w.x>990 && w.x<=1004))));
        const crossing=w.chapter===3?1465:582;
        const phase=w.elapsed%5.8;
        const zoneEntry = dir===1 ? (w.x>crossing-89 && w.x<crossing-76) : (w.x<crossing+89 && w.x>crossing+76);
        if(!zoneEntry) crossed=false;
        if(zoneEntry && phase>3.15) crossed=true;
        const hold=w.chapter>0 && zoneEntry && !crossed && phase<=3.15;
        w.step(1/60,{dir:hold?0:dir, jump:jump||!w.grounded, pressed:jump});
    }
    throw Error("Không đi tới được " + target.id + " từ x=" + w.x + ", y=" + w.y);
}"""


def close_modal(page):
    close = page.locator("dialog[open] .close")
    if close.count():
        close.click()


def play(page):
    report = {}
    page.goto(URL, wait_until="networkidle")
    page.wait_for_function("window.__sg?.world && !document.querySelector(\'dialog\').open")
    for chapter in range(5):
        assert page.evaluate("window.__sg.world.chapter") == chapter
        spots = page.evaluate("window.__sg.world.spots")
        ordered = sorted((s for s in spots if s["kind"] != "exit"), key=lambda s: s["x"])
        ordered.append(next(s for s in spots if s["kind"] == "exit"))
        for spot in ordered:
            report[spot["id"]] = page.evaluate(WALK, spot)
            page.wait_for_timeout(40)
            if spot["kind"] in ("stamp","bonus"):
                page.wait_for_timeout(500)
                native_frame(page, f"site-{spot['id']}")
            page.keyboard.press("e")
            page.wait_for_timeout(40)
            if spot["kind"] == "exit":
                advance(page, chapter)
            else:
                close_modal(page)
    return report


def advance(page, chapter):
    if chapter < 4:
        button = page.locator("dialog[open] .primary")
        if button.count():
            button.click()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width":1440,"height":900})
        report = play(page)
        result = page.evaluate("window.__sg.save")
        assert len(result["stamps"]) == 14 and len(result["foods"]) == 10
        assert len(result["secrets"]) == 10 and result["finished"]
        page.screenshot(path=OUT/"ending.png")
        page.reload()
        assert page.evaluate("window.__sg.save.finished")
        (OUT/"journey.json").write_text(json.dumps({"route":report,"save":result}, ensure_ascii=False, indent=2), encoding="utf-8")
        browser.close()
