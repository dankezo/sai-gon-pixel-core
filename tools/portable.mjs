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
const art = Object.fromEntries(
  readdirSync("dist/art")
    .filter((f) =>
      /^(actors-|traffic-|portrait-|tree|tamarind|house-|cloud-|facade-|skyline-|garden-).*\.webp$/.test(
        f,
      ),
    )
    .map((f) => [
      f.slice(0, -5),
      "data:image/webp;base64," +
        readFileSync(join("dist/art", f)).toString("base64"),
    ]),
);
html = html.replace(
  "<head>",
  "<head><script>window.saigonArt=" + JSON.stringify(art) + "</script>",
);
writeFileSync("dist/choi-ngay.html", html);
