// A self-contained build for players who open the downloaded file directly.
import { readFileSync, writeFileSync } from "node:fs";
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
    "<style>" + readFileSync(join("dist", path), "utf8") + "</style>",
);
writeFileSync("dist/choi-ngay.html", html);
