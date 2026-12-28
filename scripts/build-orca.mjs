import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const out = "build/stillword-orca";
await rm(out, { recursive: true, force: true });
await mkdir(out + "/vendor", { recursive: true });
await Promise.all([
  cp("README.md", out + "/README.md"),
  cp("orca/images", out + "/images", { recursive: true }),
  cp("orca/orca-plugin.json", out + "/orca-plugin.json"),
  cp("index.html", out + "/index.html"),
  cp("public/favicon.svg", out + "/favicon.svg"),
  cp("public/licenses", out + "/licenses", { recursive: true }),
  cp("node_modules/mermaid/dist/mermaid.min.js", out + "/vendor/mermaid.min.js"),
]);
await build({
  entryPoints: ["orca/editor.jsx"], outfile: out + "/assets/reader.js",
  bundle: true, jsx: "automatic", format: "esm", minify: true,
  define: { "process.env.NODE_ENV": '"production"' }, legalComments: "linked",
});
await mkdir("dist", { recursive: true });
await rm("dist/stillword-orca.zip", { force: true });
execFileSync("zip", ["-qr", "../dist/stillword-orca.zip", "stillword-orca"], { cwd: "build" });
