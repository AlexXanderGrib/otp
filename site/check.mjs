import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  readFileSync,
  readdirSync,
  mkdtempSync,
  writeFileSync,
  rmSync
} from "node:fs";
import { join, sep } from "node:path";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

const read = (file) => readFileSync(file, "utf8");
const output = "site/output";
const origin = new URL(
  process.env.SITE_URL || JSON.parse(read("package.json")).homepage
).origin;
const files = readdirSync(output, {
  recursive: true,
  withFileTypes: true
}).filter((f) => f.isFile());
const assets = new Map(
  files.map((f) => [
    join(f.parentPath, f.name)
      .slice(output.length)
      .split(sep)
      .join("/")
      .replace(/index\.html$/, ""),
    read(join(f.parentPath, f.name))
  ])
);
const map = assets.get("/sitemap.xml");
const titles = new Set();
for (const [path, content] of assets) {
  if (!path.endsWith("/") && path !== "/404.html") continue;
  assert.equal(content.match(/<h1\b/g)?.length, 1, path);
  // The saved theme must apply before CSS, including on error pages.
  const script = content
    .split('<link rel="stylesheet"')[0]
    .match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert(script?.includes("dataset.theme"), path);
  const hash = createHash("sha256").update(script).digest("base64");
  assert(assets.get("/_headers").includes("'sha256-" + hash + "'"), path);
  const title = content.match(/<title>(.+?)<\/title>/)?.[1];
  assert(title && !titles.has(title), title);
  titles.add(title);
  if (path !== "/404.html") {
    assert(map.includes("<loc>" + origin + path + "</loc>"), path);
    assert(
      content.includes('rel="canonical" href="' + origin + path + '"'),
      path
    );
    const alt = content.match(/type="text\/markdown" href="([^"]+)"/)[1];
    assert(assets.get("/llms.txt").includes("(" + alt + ")"), alt);
  }
  for (const [, href] of content.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = new URL(href, origin + path);
    if (url.origin !== origin) continue;
    const target = assets.get(url.pathname);
    assert(target, path + " links to missing " + href);
    if (url.hash)
      assert(
        target.includes('id="' + url.hash.slice(1) + '"'),
        path + " links to missing " + href
      );
  }
}
assert.equal(titles.size - 1, map.match(/<loc>/g).length);
console.log(titles.size - 1, "pages and 404 checked");
for (const file of ["/", "/style.css", "/client.js", "/demo.js"])
  console.log(file, gzipSync(assets.get(file)).length, "bytes gzip");

// Compile every independent snippet with the package's own exports, then
// compare actual console output to the documented results.
const directory = mkdtempSync("site/.examples-");
try {
  const examples = [];
  for (const file of [
    "README.md",
    ...readdirSync("docs/guides").map((p) => "docs/guides/" + p)
  ]) {
    for (const [, code] of read(file).matchAll(
      /^```(?:ts|typescript)\n([\s\S]*?)^```/gm
    )) {
      const input = join(directory, examples.length + ".mts");
      writeFileSync(input, code);
      const expected = [...code.matchAll(/console\.log\(.*\); \/\/ (.+)/g)].map(
        (m) => m[1]
      );
      examples.push({ input, expected, file });
    }
  }
  execFileSync(
    process.execPath,
    [
      "node_modules/typescript/bin/tsc",
      "--ignoreConfig",
      "--strict",
      "--target",
      "es2022",
      "--module",
      "nodenext",
      "--skipLibCheck",
      ...examples.map((e) => e.input)
    ],
    { stdio: "inherit" }
  );
  for (const { input, expected, file } of examples) {
    const result = execFileSync(
      process.execPath,
      [input.replace(/\.mts$/, ".mjs")],
      { encoding: "utf8" }
    );
    assert.equal(result.trim(), expected.join("\n"), file);
  }
  console.log(examples.length, "TypeScript examples checked");
} finally {
  rmSync(directory, { recursive: true, force: true });
}
