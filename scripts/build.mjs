import { build } from "esbuild";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
await rm("dist", { recursive: true, force: true });
await mkdir("dist/vendor", { recursive: true });
await cp("public", "dist", { recursive: true });
await cp("index.html", "dist/index.html");
await cp(
  "node_modules/mermaid/dist/mermaid.min.js",
  "dist/vendor/mermaid-11.17.2.min.js",
);
await writeFile("dist/.nojekyll", "");
await build({
  entryPoints: ["src/main.jsx"],
  outfile: "dist/assets/reader.js",
  bundle: true,
  minify: true,
  jsx: "automatic",
  format: "esm",
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "linked",
});
