const loaded = new Map<string, Promise<HTMLImageElement>>();
const images = new Map<string, HTMLImageElement>();
const embedded = (window as Window & { saigonArt?: Record<string, string> })
  .saigonArt;
export function loadPainting(id: string) {
  let pending = loaded.get(id);
  if (!pending) {
    const picture = new Image();
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      let failures = 0;
      const failed = () => {
        if (!embedded && failures < 3) {
          failures++;
          setTimeout(() => {
            picture.src = new URL(
              "art/" + id + ".webp?retry=" + failures,
              document.baseURI,
            ).href;
          }, 300 * failures);
          return;
        }
        loaded.delete(id);
        reject(new Error("Không tải được tranh " + id));
      };
      picture.onerror = failed;
      picture.onload = () => {
        void picture.decode().then(() => {
          images.set(id, picture);
          resolve(picture);
        }, failed);
      };
      picture.src =
        embedded?.[id] ?? new URL("art/" + id + ".webp", document.baseURI).href;
    });
    loaded.set(id, pending);
  }
  return pending;
}
const retries = new Map<string, number>();
function requestPainting(id: string) {
  if (images.has(id)) return;
  if ((retries.get(id) ?? 0) > performance.now()) return;
  void loadPainting(id).catch(() => retries.set(id, performance.now() + 3500));
}
export function lookup(id: string) {
  const picture = images.get(id);
  if (!picture) requestPainting(id);
  return picture;
}
