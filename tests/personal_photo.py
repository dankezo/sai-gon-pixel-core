"""Kiểm khung ngắm bằng ảnh NASA của Eileen Collins (mẫu astronaut của scikit-image)."""
import sys
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from browser import OUT
from street_acceptance import continue_save

def jpeg(image):
    buf=BytesIO()
    image.save(buf,format="JPEG")
    return {"name":"selfie.jpg","mimeType":"image/jpeg","buffer":buf.getvalue()}

def check(browser,url):
    page=browser.new_page(viewport={"width":390,"height":844},has_touch=True)
    posts=[]; requests=[]; errors=[]
    page.on("request",lambda r: (requests.append(r.url),posts.append(r.url) if r.method=="POST" else None))
    page.on("pageerror",lambda err: errors.append(str(err)))
    continue_save(page,url,camera=True,film=2)
    page.keyboard.press("c")
    picker=page.locator(".portrait-picker")
    picker.wait_for()
    assert not any("/portrait-engine/" in u for u in requests)
    source=picker.locator("input[type=file]")
    source.set_input_files(jpeg(Image.new("RGB",(512,512),"white")))
    picker.get_by_text("Chưa thấy người",exact=False).wait_for(timeout=40000)
    source.set_input_files(Path(__file__).parent/"fixtures"/"eileen-collins.jpg")
    page.locator(".camera-progress:visible").wait_for()
    page.wait_for_function("!document.querySelector('.camera-progress:not([hidden])') && document.querySelector('.pose-choice')?.hidden", timeout=40000)
    assert not page.locator(".pose-choice:visible").count()
    page.screenshot(path=OUT/"selfie-ca-nhan-khung-ngam.png")
    page.get_by_role("button",name="Chụp ảnh",exact=True).click()
    page.get_by_text("Đang in ảnh…",exact=True).wait_for()
    with page.expect_download() as capture:
        page.get_by_role("button",name="Lưu ảnh",exact=True).click()
    out=OUT/"selfie-ca-nhan.png"
    capture.value.save_as(out)
    assert Image.open(out).size==(336,432)
    assert page.evaluate("__sg.save.film===1 && __sg.save.photos.length===1")
    page.get_by_role("button",name="Cất ảnh").click()
    assert not posts and not errors,(posts,errors)
    page.close()

def group_photo(browser,url):
    page=browser.new_page(viewport={"width":320,"height":568},has_touch=True,is_mobile=True)
    continue_save(page,url,mode="explore",atLake=True,lakeStep="framing",lakeFilm=1,jobs=["fish","guitar"])
    source=page.locator(".lake-album-page input[type=file]")
    source.set_input_files(Path(__file__).parent/"fixtures"/"eileen-collins.jpg")
    page.locator(".camera-progress:visible").wait_for()
    page.wait_for_function("!document.querySelector('.camera-progress:not([hidden])') && document.querySelector('.pose-choice')?.hidden", timeout=40000)
    # The back button must fit beside the toolbar and above the chapter strip.
    assert page.evaluate("""()=>{const exit=document.querySelector('.lake-street-exit').getBoundingClientRect();
      return ['.lake-toolbar','.lake-chapter'].every(s=>{const r=document.querySelector(s).getBoundingClientRect();
      return exit.bottom<=r.top || exit.right<=r.left || exit.left>=r.right || exit.top>=r.bottom})}""")
    page.get_by_role("button",name="Chụp ảnh cả nhóm",exact=True).click()
    with page.expect_download() as result:
        page.get_by_role("button",name="Lưu ảnh",exact=True).click()
    output=OUT/"anh-nhom-anh-ca-nhan.png"
    result.value.save_as(output)
    with Image.open(output) as image:
        assert image.size==(900,600)
        # Dark ink and saffron letter pixels of the mark in the lower left.
        colours=image.convert("RGB").crop((15,554,146,587)).getcolors(6000)
        assert any(colour==(32,56,62) and n>500 for n,colour in colours)
        assert any(colour==(255,221,148) for n,colour in colours)
    assert page.evaluate("__sg.save.photos.includes('lakeside#buoi-chieu') && __sg.save.lakeFilm===0")
    page.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        with pw.chromium.launch() as browser:
            for url in sys.argv[1:]:
                check(browser,url)
                group_photo(browser,url)
                print("Đã tách nền, ghép chân dung, in và tải PNG.",flush=True)
