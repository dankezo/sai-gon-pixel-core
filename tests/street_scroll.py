"""Đi và quay lại cùng một đoạn phố trên gói public hoặc local, ghi gameplay + phép đo vẽ.

python tests/street_scroll.py https://dankezo.github.io/sai-gon-pixel-core/?qa public-truoc
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright
from browser import enter_street, OUT
from journey import close_modal, drive


TRACE = """(() => {
  const original=CanvasRenderingContext2D.prototype.drawImage;
  const detail={};
  window.__drawEvidence=detail;
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if (this.canvas.id==='game' && image instanceof HTMLImageElement && image.src) {
      const w=window.__sg?.world;
      if (w && Math.abs(w.x%8)<2.01) {
        const filename=image.src.split('/').pop().split('?')[0], x=Math.round(w.x/8)*8;
        const dst=args.length===8?args.slice(4):args;
        const big=(dst[2]??image.width)>=this.canvas.width*.80 && (dst[3]??image.height)>=this.canvas.height*.80;
        const semi=big && this.globalAlpha>.005 && this.globalAlpha<.995;
        const key=(big?'full/':'partial/')+filename;
        if (big || !detail[key]) {
          const entry=detail[key]??={samples:0,exampleX:x,blends:[],alpha:[]};
          entry.samples++;
          if(semi && entry.blends.at(-1)!==x && entry.blends.length<80) {
            entry.blends.push(x); entry.alpha.push(Math.round(this.globalAlpha*1000)/1000);
          }
        }
      }
    }
    return original.call(this,image,...args);
  };
})()"""


def capture(engine,url,label,size):
    width,height=size
    tall=height>width
    name=f"QA-rue-{label}-{'doc' if tall else 'ngang'}"
    errors=[]
    shots=[]
    with TemporaryDirectory() as tmp:
        browser=engine.launch()
        dims=dict(width=width,height=height)
        video=dict(width=390,height=844) if tall else dict(width=960,height=600)
        ctx=browser.new_context(viewport=dims,has_touch=tall,
                                record_video_dir=tmp,record_video_size=video)
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script(TRACE)
        response=page.goto(url,wait_until='networkidle')
        assert response.ok
        enter_street(page)
        page.wait_for_function("window.__sg?.world && !document.querySelector('dialog').open")
        src=page.locator('script[type=module]').first.get_attribute('src')
        bundle=sha256(page.request.get(urljoin(url,src)).body()).hexdigest()
        pins=page.evaluate("window.__sg.world.spots.filter(s=>['dinh','ducba'].includes(s.id))")
        cathedral=next(pin for pin in pins if pin["id"]=="ducba")
        midpoints={225,415,845,cathedral["x"]-160,cathedral["x"]-48,cathedral["x"]}
        def snap(key):
            view=page.evaluate("""()=>{const w=window.__sg.world;return {x:w.x,y:w.y,grounded:w.grounded,
                facing:w.facing,chapter:w.chapter,viewport:[innerWidth, innerHeight],canvas:[game.width, game.height]}}""")
            path=OUT/f"{name}-{key}.png"
            page.screenshot(path=path)
            shots.append({"key":key,"file":path.name,**view})
        snap("entree")
        for x in sorted(midpoints):
            drive(page,{"id":"pose","kind":"position","x":x,"y":0})
            page.wait_for_timeout(180)
            snap(str(x))
        page.keyboard.down('Space')
        page.wait_for_function("window.__sg.world.y < -20",timeout=1500,polling='raf')
        snap("saut")
        page.keyboard.up('Space')
        page.wait_for_function("window.__sg.world.grounded===true",polling='raf')
        page.keyboard.press('e');page.wait_for_timeout(350)
        snap("info");close_modal(page)
        drive(page,{"id":"retour","kind":"position","x":cathedral["x"]-130,"y":0})
        snap("retour")
        trace=page.evaluate("window.__drawEvidence")
        recorded=page.video
        ctx.close()
        assert recorded
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(recorded.path()),
                        "-c:v","libx264","-crf","19","-pix_fmt","yuv420p","-movflags","+faststart",
                        str(OUT/f"{name}.mp4")],check=True)
        browser.close()
    report={"url":url,"bundle":src,"sha256":bundle,"shots":shots,"draw":trace,"errors":errors}
    (OUT/f"{name}.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
    print(name,src, "captures",len(shots),"exceptions",errors,flush=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument('url');parser.add_argument('label');parser.add_argument('--portrait',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as pw:
        capture(pw.chromium,args.url,args.label,(390,844) if args.portrait else (1440,900))
