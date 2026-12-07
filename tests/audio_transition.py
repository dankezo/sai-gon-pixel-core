"""Kiểm việc đổi nguồn trên cùng phần tử nhạc sau khi vào phố bằng sân tập."""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4212/?qa"
CHECK = r"""
const nativePlay = HTMLMediaElement.prototype.play;
const allowed = new WeakSet();
window.scoreStarts = [];
window.scoreVolumes = [];
HTMLMediaElement.prototype.play = function () {
  const title = this.src.includes('/music/saigon-saturdays.mp3');
  const piano = this.src.includes('/music/piano-1.mp3');
  if (title) allowed.add(this);
  if (piano && !allowed.has(this)) {
    return Promise.reject(new DOMException('A new element needs a gesture', 'NotAllowedError'));
  }
  if (title || piano) {
    window.scoreAudio = this;
    scoreStarts.push(title ? 'title' : 'piano');
  }
  return nativePlay.call(this);
};
const Ctx = window.AudioContext;
if (Ctx?.prototype.createMediaElementSource) {
  const route = Ctx.prototype.createMediaElementSource;
  Ctx.prototype.createMediaElementSource = function (media) {
    const source = route.call(this, media);
    const connect = source.connect.bind(source);
    source.connect = function(node, ...args) {
      if (media === window.scoreAudio) window.scoreGain = node.gain;
      return connect(node, ...args);
    };
    return source;
  };
}
function capture() {
  if (window.scoreAudio) scoreVolumes.push([scoreStarts.at(-1), window.scoreGain?.value ?? scoreAudio.volume]);
  requestAnimationFrame(capture);
}
capture();
"""

def check(browser):
    page = browser.new_page(viewport={"width":844,"height":390}, has_touch=True, is_mobile=True)
    page.add_init_script(CHECK)
    page.goto(URL)
    page.locator("#scene-load").wait_for(state="hidden")
    page.wait_for_function("scoreStarts[0] === 'title'")
    # Tap a character first, as on a phone whose autoplay permission was denied.
    page.get_by_role("button", name="Trang", exact=True).tap()
    page.wait_for_function("!scoreAudio.paused && scoreAudio.currentTime > .1")
    page.get_by_role("button", name="Chơi ngay", exact=True).tap()
    page.get_by_role("button", name="Bỏ qua", exact=True).tap()
    page.wait_for_function("scoreStarts.includes('title') && !scoreAudio.paused && scoreAudio.currentTime > .12")
    page.locator('[data-mode="practice"]').wait_for()
    page.keyboard.down("ArrowRight")
    page.wait_for_function("document.querySelector('#stage').dataset.ready === 'dinh'")
    page.keyboard.up("ArrowRight")
    page.wait_for_function("scoreStarts.includes('piano') && !scoreAudio.paused && scoreAudio.currentTime > .9")
    title, piano = page.evaluate("""
      () => ['title','piano'].map(state=>scoreVolumes.filter(([s])=>s===state).map(([,value])=>value))
    """)
    assert max(title) >= .09 and min(title) < .015
    assert max(piano) >= .09 and min(piano) < .015
    assert page.evaluate("window.__sg.save.music")
    page.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        for name in ("chromium", "webkit"):
            with getattr(pw, name).launch() as browser:
                check(browser)
                print(name, "đã tự vào piano và giảm/tăng âm lượng qua sân tập.", flush=True)
