"""Kiểm tra nút đang hiện, chồng lấn và khả năng chạm thực tế của từng màn giao diện."""
import json,sys
from playwright.sync_api import sync_playwright
from street_acceptance import continue_save
from browser import OUT
URL=sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4191/?qa"

def inspect(page,selector):
    return page.eval_on_selector(selector,"""root=>{
      const ww=innerWidth,hh=innerHeight;
      const nodes=[...root.querySelectorAll('button,input,summary')].filter(e=>!e.disabled&&e.offsetWidth&&e.offsetHeight);
      const overlaps=[],outside=[];
      const rects=nodes.map(e=>e.getBoundingClientRect());
      nodes.forEach((e,i)=>{const a=rects[i],name=e.getAttribute('aria-label')||e.textContent.trim();
        if(a.left< -1||a.right>ww+1)outside.push(name);
        for(let j=i+1;j<nodes.length;j++){
          const b=rects[j];if(Math.min(a.bottom,b.bottom,hh)-Math.max(a.top,b.top,0)>2&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>2)overlaps.push([name,nodes[j].textContent.trim()]);
        }
      });return {overlaps,outside,controls:nodes.length};
    }""")

def menu(page,id):
    page.locator("#"+id).click()
    page.locator("dialog[open]").wait_for()
    if id=="pause":
        heading=page.locator("dialog[open] h2").inner_text()
        assert heading=="Tạm dừng",(page.viewport_size,heading,page.locator("dialog[open]").inner_text()[:220])

def run():
    with sync_playwright() as pw:
        b=pw.chromium.launch();report={}
        for w,h in [(320,568),(390,844),(844,390),(1440,900)]:
            pg=b.new_page(viewport={"width":w,"height":h},has_touch=w!=1440)
            print(f"{w}×{h}",flush=True)
            continue_save(pg,URL,camera=True)
            if w < 500:
                previous=pg.evaluate("__sg.world.mapId")
                pg.evaluate("__sg.setLocation('duongsach')")
                pg.wait_for_selector("#stage[data-ready=duongsach]")
                lines=pg.locator("#scene-label").evaluate("e=>e.clientHeight/parseFloat(getComputedStyle(e).lineHeight)")
                assert lines < 2.2,(w,"Tên Đường Sách xuống quá hai dòng",lines)
                pg.evaluate("id=>__sg.setLocation(id)",previous)
                pg.wait_for_function("document.querySelector('#stage').dataset.ready===__sg.world.mapId")
            each={}
            def check(label,selector="dialog[open]"):
                result=inspect(pg,selector);each[label]=result
                assert not result["outside"] and not result["overlaps"],(w,h,label,result)
            def close():pg.locator("dialog[open] .close").click()
            pg.wait_for_timeout(350);check("Phố","#stage")
            menu(pg,"pause");check("Tạm dừng")
            pg.locator("dialog[open]").get_by_role("button",name="Cài đặt",exact=True).click();check("Cài đặt");close()
            menu(pg,"map-open");check("Bản đồ")
            pg.locator(".row-btn").first.click();check("Danh sách màn");close()
            menu(pg,"album")
            for tab in ("Dấu phố","Món ăn","Ảnh chụp"):
                pg.get_by_role("button",name=tab,exact=True).click();check(tab)
            pg.get_by_role("button",name="Dấu phố",exact=True).click()
            assert not pg.locator("dialog").get_by_role("button",name="Bưu thiếp").count()
            pg.locator(".passport-stamp").first.click();check("Trang ảnh tư liệu")
            pg.wait_for_function("document.querySelector('.location-photo img')?.naturalWidth > 200")
            pg.get_by_role("button",name="Về sổ dấu").click();check("Trang sổ dấu")
            close()
            pg.evaluate("__sg.world.x=__sg.world.photoX");pg.keyboard.press("e")
            pg.locator("#selfie-preview").wait_for();pg.get_by_role("button",name="Đổi bên").click();check("Khung ngắm")
            pg.get_by_role("button",name="Chụp ảnh",exact=True).click();pg.wait_for_function("__sg.save.photos.length>0")
            menu(pg,"album");pg.get_by_role("button",name="Ảnh chụp").click()
            pg.locator(".photo-print:enabled").first.click();check("Ảnh phóng lớn")
            pg.get_by_role("button",name="Về album").click();check("Album có ảnh");close()
            report[f"{w}x{h}"]=each;pg.close()
        b.close()
    (OUT/"qa-hop-thoai.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
    print(sum(map(len,report.values())),"lượt kiểm tra giao diện đạt")
if __name__=="__main__":run()
