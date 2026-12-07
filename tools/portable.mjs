// A self-contained build for players who open the downloaded file directly.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
let html = readFileSync("dist/index.html", "utf8");
html = html.replace(
  /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
  (_, path) =>
    '<script type="module">' +
    readFileSync(join("dist", path), "utf8").replace(
      /<\/script/gi,
      "<\\/script",
    ) +
    "</script>",
);
html = html.replace(
  /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
  (_, path) =>
    "<style>" +
    readFileSync(join("dist", path), "utf8").replace(
      /url\(([^)]*\.woff2)\)/g,
      (_, url) =>
        "url(data:font/woff2;base64," +
        readFileSync(join("dist/assets", url)).toString("base64") +
        ")",
    ) +
    "</style>",
);
html = html.replace(/href="(?:\.\/)?favicon\.svg"/,
  'href="data:image/svg+xml;base64,' + readFileSync("dist/favicon.svg").toString("base64") + '"');
const portraitFiles = Object.fromEntries(readdirSync("dist/portrait-engine")
  .filter(name => /\.(js|mjs|wasm|onnx)$/.test(name))
  .map(name => [name,readFileSync(join("dist/portrait-engine",name)).toString("base64")]));
const art = Object.fromEntries(
  readdirSync("dist/art")
    .filter((f) =>
      f !== "lake-gestures.webp" && /^(scene-|streetwall-|venue-|lake-|actors-|traffic-|portrait-|tree|tamarind|house-|cloud-|facade-|skyline-|garden-).*\.webp$/.test(
        f,
      ),
    )
    .map((f) => [
      f.slice(0, -5),
      "data:image/webp;base64," +
        readFileSync(join("dist/art", f)).toString("base64"),
    ]),
);
const places = Object.fromEntries(
  readdirSync("dist/art/places").map((f) => [
    f.slice(0, -5),
    "data:image/webp;base64," +
      readFileSync(join("dist/art/places", f)).toString("base64"),
  ]),
);
const dining = Object.fromEntries(
  readdirSync("dist/art/dining")
    .filter((f) => f.endsWith(".mp4"))
    .map((f) => [
      f.slice(0, -4),
      "data:video/mp4;base64," +
        readFileSync(join("dist/art/dining", f)).toString("base64"),
    ]),
);
const posters = Object.fromEntries(
  readdirSync("dist/art/dining").filter(name => name.endsWith(".webp")).map(name => [
    name.slice(0, -5),
    "data:image/webp;base64," + readFileSync(join("dist/art/dining", name)).toString("base64"),
  ]),
);
const sounds = Object.fromEntries(
  readdirSync("dist/sfx")
    .filter((f) => f.endsWith(".mp3"))
    .map((f) => [
      f.slice(0, -4),
      "data:audio/mpeg;base64," +
        readFileSync(join("dist/sfx", f)).toString("base64"),
    ]),
);
const music = Object.fromEntries(readdirSync("dist/music").filter(f => (f.startsWith("piano-") || f === "saigon-saturdays.mp3") && f.endsWith(".mp3"))
  .map(f => [f, "data:audio/mpeg;base64," + readFileSync(join("dist/music", f)).toString("base64")]));
html = html.replace(
  "<head>",
  "<head><script>window.saigonPortraitFiles="+JSON.stringify(portraitFiles)+";window.saigonArt=" +
    JSON.stringify(art) +
    ";window.saigonPlaces=" +
    JSON.stringify(places) +
    ";window.saigonSounds=" +
    JSON.stringify(sounds) +
    ";window.saigonPiano=" +
    JSON.stringify(
      "data:audio/mpeg;base64," +
        readFileSync("dist/music/gio-ngang-bo-cat.mp3").toString("base64"),
    ) +
    ";window.saigonStreetMusic=" +
    JSON.stringify(music) +
    ";window.saigonDining=" +
    JSON.stringify(dining) +
    ";window.saigonDishPosters=" + JSON.stringify(posters) +
    "</script>",
);
const notices = ["ORT-LICENSE","ORT-ThirdPartyNotices.txt","MEDIAPIPE-LICENSE.txt"]
  .map(file => readFileSync(join("dist/portrait-engine",file),"utf8"));
html = html.replace("</body>",() =>
  '<script type="application/json" id="portrait-licenses">' +
  JSON.stringify(notices).replace(/</g,"\\u003c") + "</script></body>");
writeFileSync("dist/choi-ngay.html", html);
