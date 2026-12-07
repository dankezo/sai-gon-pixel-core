export const lakeSteps = [
  "arrival",
  "welcome",
  "hello",
  "friends",
  "roam",
  "camera",
  "group",
  "framing",
  "hammock",
  "sleep",
  "night",
  "awake",
  "question",
  "reply",
  "goodnight",
  "walk",
  "tent",
  "certificate",
  "credits",
  "complete",
] as const;
export type LakeStep = (typeof lakeSteps)[number];
export interface Save {
  version: 1;
  hearts: number;
  mode: "explore" | "challenge";
  cameraStops: string[];
  film: number;
  lakeFilm: number;
  exportedLakePhoto: boolean;
  fishCaught: number;
  jobs: string[];
  controls: "buttons" | "stick";
  atLake: boolean;
  visited?: string[];
  viewpoints: string[];
  mapId?: string;
  lakeStep: LakeStep;
  lakeReply?: "Quá oke!" | "Cũng được đấy chứ...";
  outfit: boolean;
  chapter: number;
  unlocked: number;
  x: number;
  hero: "Dũng" | "Trang";
  stamps: string[];
  foods: string[];
  secrets: string[];
  photos: string[];
  started: boolean;
  finished: boolean;
  music: boolean;
  sound: boolean;
  motion: boolean;
  camera: boolean;
  rideLeft: number;
  fuelReadyAt: number;
  challenges: string[];
}
const release =
  typeof document === "undefined"
    ? "local"
    : document.querySelector<HTMLMetaElement>('meta[name="sg-build"]')
        ?.content || "local";
const key = "sgpix.postcards.v1/" + release;
export function restartSave() {
  try {
    localStorage.removeItem(key);
  } catch {
    /* A reload also resets an in-memory run. */
  }
}
export function load(): Save {
  const defaults: Save = {
    version: 1,
    hearts: 3,
    mode: "explore",
    cameraStops: [],
    film: 0,
    lakeFilm: 0,
    exportedLakePhoto: false,
    fishCaught: 0,
    jobs: [],
    controls: "buttons",
    atLake: false,
    lakeStep: "arrival",
    outfit: false,
    chapter: 0,
    unlocked: 0,
    x: 116,
    hero: "Dũng",
    viewpoints: [],
    stamps: [],
    foods: [],
    secrets: [],
    photos: [],
    started: false,
    finished: false,
    music: true,
    sound: true,
    motion: true,
    camera: false,
    rideLeft: 0,
    fuelReadyAt: 0,
    challenges: [],
  };
  try {
    localStorage.setItem("sgpix.active-slot", key);
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (v?.version !== 1) return defaults;
    defaults.mode = v.mode === "challenge" ? "challenge" : "explore";
    defaults.film = Number.isInteger(v.film)
      ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, v.film))
      : v.camera
        ? 6
        : 0;
    defaults.lakeFilm = Number.isInteger(v.lakeFilm)
      ? Math.max(0, Math.min(1, v.lakeFilm))
      : 0;
    defaults.fishCaught = Number.isInteger(v.fishCaught)
      ? Math.max(0, Math.min(3, v.fishCaught))
      : 0;
    for (const k of [
      "jobs",
      "cameraStops",
      "viewpoints",
      "stamps",
      "foods",
      "secrets",
      "photos",
      "challenges",
    ] as const)
      defaults[k] = Array.isArray(v[k])
        ? [
            ...new Set<string>(
              v[k].filter((a: unknown) => typeof a === "string"),
            ),
          ]
        : [];
    if (v.camera && !Array.isArray(v.cameraStops)) defaults.cameraStops = ["may-anh"];
    for (const k of [
      "exportedLakePhoto",
      "started",
      "finished",
      "music",
      "sound",
      "motion",
      "outfit",
      "camera",
    ] as const)
      if (typeof v[k] === "boolean") defaults[k] = v[k];
    for (const k of ["chapter", "unlocked"] as const)
      if (Number.isInteger(v[k])) defaults[k] = Math.min(4, Math.max(0, v[k]));
    defaults.chapter = Math.min(defaults.chapter, defaults.unlocked);
    defaults.controls = v.controls === "stick" ? "stick" : "buttons";
    defaults.hearts = Number.isInteger(v.hearts)
      ? Math.max(0, Math.min(3, v.hearts))
      : 3;
    if (Array.isArray(v.visited))
      defaults.visited = v.visited.filter(
        (id: unknown) => typeof id === "string",
      );
    if (typeof v.mapId === "string") defaults.mapId = v.mapId;
    if (v.lakeReply === "Quá oke!" || v.lakeReply === "Cũng được đấy chứ...")
      defaults.lakeReply = v.lakeReply;
    defaults.atLake = v.atLake === true;
    if (lakeSteps.includes(v.lakeStep)) defaults.lakeStep = v.lakeStep;
    defaults.hero = v.hero === "Trang" ? "Trang" : "Dũng";
    defaults.x = Number.isFinite(v.x) ? Math.max(0, v.x) : 116;
    defaults.rideLeft = Number.isFinite(v.rideLeft)
      ? Math.max(0, Math.min(10, v.rideLeft))
      : 0;
    defaults.fuelReadyAt = Number.isFinite(v.fuelReadyAt)
      ? Math.max(0, v.fuelReadyAt)
      : 0;
    return defaults;
  } catch {
    return defaults;
  }
}
export function persist(save: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
let db: Promise<IDBDatabase> | undefined;
async function photos() {
  if (!db)
    db = new Promise<IDBDatabase>((yes, no) => {
      const r = indexedDB.open("sgpix.photos", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("images");
      r.onsuccess = () => yes(r.result);
      r.onerror = () => no(r.error);
    });
  return db;
}
export async function storePhoto(id: string, blob: Blob) {
  // Some WebKit builds cannot clone Blob values into IndexedDB.
  const [d, bytes] = await Promise.all([photos(), blob.arrayBuffer()]);
  await new Promise<void>((yes, no) => {
    const t = d.transaction("images", "readwrite");
    t.objectStore("images").put({ type: blob.type, bytes }, id);
    t.oncomplete = () => yes();
    t.onerror = t.onabort = () => no(t.error);
  });
}
export async function getPhoto(id: string) {
  const d = await photos();
  return new Promise<Blob | undefined>((yes, no) => {
    const r = d.transaction("images").objectStore("images").get(id);
    r.onsuccess = () => {
      const image = r.result;
      // Existing albums store Blob objects directly.
      yes(image?.bytes instanceof ArrayBuffer ? new Blob([image.bytes], { type: image.type }) : image);
    };
    r.onerror = () => no(r.error);
  });
}
