"""Đo thời gian thực giữa hai khung hình trên cùng tuyến và cùng kích thước màn."""
import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from lakeside import reach_hammock
from browser import enter_street,OUT
from street_acceptance import continue_save

def measure(page,chapter,x,ride=False):
    page.evaluate("""([c,x,r])=>{const m=__sg.itinerary.find(m=>m.chapter===c && m.start<=x && m.end>x);__sg.setLocation(m.site.id);const w=__sg.world;w.x=x;
      if(r)w.ride();}""",[chapter,x,ride])
    return walking_frames(page)

def walking_frames(page):
    page.wait_for_timeout(350)
    page.keyboard.down("ArrowRight")
    try:
        return page.evaluate("""()=>new Promise(done=>{
          let prev=0;const d=[];
          function sample(now){if(prev)d.push(now-prev);prev=now;
            if(d.length<125)return requestAnimationFrame(sample);
            const mean=d.reduce((a,b)=>a+b)/d.length;d.sort((a,b)=>a-b);
            done({fps:+(1000/mean).toFixed(1),p95:+d[Math.floor(d.length*.95)].toFixed(1),over33:d.filter(x=>x>33.8).length})}
          requestAnimationFrame(sample)})""")
    finally:page.keyboard.up("ArrowRight")

if __name__=="__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        result={}
        for mode,size in [('desktop',(1440,900)),('mobile',(390,844))]:
            pg=b.new_page(viewport=dict(zip(('width','height'),size)),has_touch=mode=='mobile')
            pg.goto(sys.argv[1],wait_until='networkidle');enter_street(pg)
            result[mode]={label:measure(pg,*route) for label,route in [('trees',(0,110)),('river',(2,568,True)),('night',(1,2640))]}
            continue_save(pg,sys.argv[1],finished=True,photos=["lakeside#buoi-chieu"],jobs=["fish","guitar"],lakeStep="complete")
            pg.locator("#map-open").click()
            pg.get_by_role("button",name="Bờ hồ lúc xế chiều").click()
            pg.wait_for_selector(".lake-action:enabled",state="attached")
            result[mode]["lakeside"]=walking_frames(pg)
            reach_hammock(pg)
            pg.get_by_role("button",name="Xem buổi tối").click()
            pg.get_by_role("button",name="Xem xế chiều").wait_for(timeout=12000)
            pg.wait_for_timeout(1650)
            result[mode]["camp"]=walking_frames(pg)
            pg.close()
        b.close()
    print(json.dumps(result),flush=True)
    (OUT/('pacing-'+sys.argv[2]+'.json')).write_text(json.dumps(result,indent=2))
