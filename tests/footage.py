"""Quay trực tiếp canvas khi đi và nhảy qua Dinh, xuất MP4 bằng FFmpeg.

python tests/footage.py http://127.0.0.1:4173/?qa after
"""

import base64
import sys
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import enter_street, URL, OUT, select_character, native_frame


def film(url, label):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        page=browser.new_page(viewport={"width":1440,"height":900})
        page.add_init_script("""
          const connect=AudioNode.prototype.connect;
          AudioNode.prototype.connect=function(destination,...rest){
            if(destination===this.context.destination){
              window.trackBus??=this.context.createMediaStreamDestination();
              connect.call(this,window.trackBus);
            }
            return connect.call(this,destination,...rest)
          }
        """)
        page.goto(url,wait_until="networkidle")
        enter_street(page)
        page.wait_for_function("window.__sg?.world && !document.querySelector(\'dialog\').open")
        page.keyboard.press("ArrowLeft")
        page.wait_for_function("window.trackBus?.stream.getAudioTracks().length > 0")
        native_frame(page,label+"-native")
        page.evaluate("""() => {
            const video=document.getElementById('game').captureStream(30);
            if(window.trackBus)video.addTrack(window.trackBus.stream.getAudioTracks()[0]);
            const recorder=new MediaRecorder(video,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:1800000});
            window.qaClip=new Promise(resolve=>{
                const chunks=[];
                recorder.ondataavailable=e=>chunks.push(e.data);
                recorder.onstop=()=>{
                    video.getTracks().forEach(t=>t.stop());
                    const reader=new FileReader();
                    reader.onload=()=>resolve(reader.result.split(',')[1]);
                    reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
                };
            });
            window.qaRecorder=recorder;
            recorder.start();
        }""")
        page.wait_for_timeout(500)
        page.keyboard.down("ArrowRight")
        page.wait_for_timeout(500)
        for x in (190,390,636,698,850):
            page.wait_for_function("(x)=>window.__sg.world.x>=x",arg=x,timeout=5000, polling=16)
            page.keyboard.down("Space")
            page.wait_for_timeout(400)
            page.keyboard.up("Space")
        page.wait_for_function("window.__sg.world.x>=1063",timeout=5000)
        page.keyboard.up("ArrowRight")
        page.wait_for_timeout(1300)
        page.keyboard.down("Space")
        page.wait_for_timeout(420)
        page.keyboard.up("Space")
        page.wait_for_timeout(700)
        clip=page.evaluate("async()=>{window.qaRecorder.stop();return await window.qaClip}")
        with tempfile.TemporaryDirectory() as tmp:
            webm=Path(tmp)/"capture.webm"
            webm.write_bytes(base64.b64decode(clip))
            subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(webm),
                            "-vf","fps=30,scale=960:-2:flags=neighbor","-c:v","libx264",
                            "-c:a","aac","-pix_fmt","yuv420p","-crf","16","-movflags","+faststart",
                            str(OUT/(label+".mp4"))],check=True)
        browser.close()


if __name__=="__main__":
    film(URL,sys.argv[2] if len(sys.argv)>2 else "after")
