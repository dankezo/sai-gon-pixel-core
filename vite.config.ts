import { defineConfig } from "vite";
import { execFileSync } from "node:child_process";

function release() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
  } catch {
    return "local";
  }
}
export default defineConfig({
  plugins: [
    {
      name: "save-release",
      transformIndexHtml() {
        return [
          {
            tag: "meta",
            attrs: { name: "sg-build", content: release() },
            injectTo: "head",
          },
        ];
      },
    },
  ],
});
