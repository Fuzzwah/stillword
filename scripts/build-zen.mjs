import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const out = "build/stillword-zen";
await rm(out, { recursive: true, force: true });
await mkdir(out + "/vendor", { recursive: true });
await Promise.all([
  cp("extension/manifest.json", out + "/manifest.json"),
  cp("extension/background.js", out + "/background.js"),
  cp("index.html", out + "/index.html"),
  cp("public/favicon.svg", out + "/favicon.svg"),
  cp("public/licenses", out + "/licenses", { recursive: true }),
  cp("node_modules/mermaid/dist/mermaid.min.js", out + "/vendor/mermaid.min.js"),
  build({
    entryPoints: ["extension/reader.jsx"], outfile: out + "/assets/reader.js",
    bundle: true, minify: true, jsx: "automatic", format: "esm",
    define: { "process.env.NODE_ENV": '"production"' }, legalComments: "linked",
  }),
  ...["page", "selection"].map(mode => build({
    entryPoints: ["extension/capture.js"], outfile: out + "/" + mode + ".js",
    bundle: true, minify: true, format: "iife", globalName: "StillwordCapture",
    footer: { js: "StillwordCapture.capture(" + (mode === "selection") + ");" },
  })),
]);
const archive = resolve("dist/stillword-zen.zip");
await mkdir("dist", { recursive: true });
await rm(archive, { force: true });
execFileSync("zip", ["-qr", archive, "."], { cwd: out });
