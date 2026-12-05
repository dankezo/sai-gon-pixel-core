"""Đo chi phí callback khung hình của game trên toàn bộ năm chương."""

import gzip
import json
import math
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import URL, OUT


def profile(engine):
    browser=engine.launch()
    page=browser.new_page(viewport={"width":1440,"height":900})
    page.add_init_script("""
        const raf = window.requestAnimationFrame.bind(window);
        window.frameCosts=[];
        window.requestAnimationFrame=cb=>raf(t=>{
            const start=performance.now();
            try{cb(t)}finally{window.frameCosts.push(performance.now()-start)}
        });
    """)
    page.goto(URL,wait_until="networkidle")
    page.wait_for_function("typeof window.__sg?.setChapter === 'function'")
    result=[]
    for chapter in range(5):
        page.evaluate("n=>window.__sg.setChapter(n)",chapter)
        page.wait_for_timeout(150)
        page.keyboard.down("ArrowRight")
        page.evaluate("window.frameCosts=[]")
        page.wait_for_function("window.frameCosts.length>=110",polling=100)
        page.keyboard.up("ArrowRight")
        measures=sorted(page.evaluate("window.frameCosts.slice()"))
        result.append({"chapter":chapter+1, "frames":len(measures),
                       "p95Ms":round(measures[math.ceil(0.95*len(measures))-1],2)})
    browser.close()
    return result


if __name__ == "__main__":
    report={}
    with sync_playwright() as pw:
        for engine in (pw.chromium,pw.webkit,pw.firefox):
            report[engine.name]=profile(engine)
    files=(OUT.parent/"dist").rglob("*")
    report["gzipBuildBytes"]=sum(len(gzip.compress(f.read_bytes())) for f in files if f.is_file())
    (OUT/"performance.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
