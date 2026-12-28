import { exampleFor, versions } from "./examples.mjs";
import { locales } from "./i18n.mjs";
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
const sitemap = new Map(
  [...map.matchAll(/<url><loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map(
    ([, url, body]) => [url, body]
  )
);
const titles = new Set();
const snippets = (text) => text.match(/<pre[^>]*>[\s\S]*?<\/pre>/g) ?? [];
const headings = (text) => text.match(/<h[1-6] id="[^"]+">/g);
const languageLinks = (text) =>
  [
    ...text.matchAll(
      /(?:<link|<xhtml:link) rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g
    )
  ].map(([, lang, url]) => [lang, url]);
for (const { prefix } of locales) {
  const home = assets.get(prefix + "/");
  for (const { name, version } of versions) {
    assert(home.includes(`<option value="${name}">v${version}</option>`));
    assert(home.includes(`npm install otp-io@${version}</code>`));
    for (const mode of ["TOTP", "HOTP"])
      assert(
        home.includes(
          `data-package="${name}"${name === "otp-io" ? "" : " hidden"} data-demo="${mode}"`
        )
      );
  }
  const search = JSON.parse(assets.get(prefix + "/search.json"));
  for (const [, path] of search)
    assert(path.startsWith(prefix + "/") && assets.has(path), path);
  assert.equal(search.length * locales.length, sitemap.size);
  for (const [slug, entry, field] of [
    ["2fa-generator", "codes", "keys"],
    ["otpauth-qr-code", "qr", "secret"]
  ]) {
    const path = prefix + "/tools/" + slug + "/";
    const html = assets.get(path);
    assert(html?.includes(`type="module" src="/${entry}.js"`), path);
    const article = html.match(/<article[\s\S]*?<\/article>/)[0];
    assert(article.includes("<noscript>") && !article.includes("<form"), path);
    assert(
      article.indexOf('id="widget"') > 0 &&
        article.indexOf('id="widget"') < article.indexOf("<h2"),
      path
    );
    assert(article.includes(`href="${prefix}/passport-totp/"`), path);
    const app = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]
    );
    assert.equal(app.url, origin + path);
    const result = search.find(([, url]) => url === path);
    assert(result, path);
    assert.equal(app.description, result[2], path);
    assert(app.description.includes("Base32"), path);
    assert.equal(app.inLanguage, html.match(/<html lang="([^"]+)"/)[1]);
    assert.match(html, new RegExp(`id="${field}"[^>]+autocomplete="off"`));
    const guide = assets.get(prefix + "/passport-totp/");
    const body = guide.match(/<article[\s\S]*?<\/article>/)[0];
    assert(body.includes(`href="${path}"`), path);
  }
}
const { run } = await import("./output/demo.js");
for (const { name } of versions) {
  assert.equal(await run("TOTP", name), "94287082 true");
  assert.equal(await run("HOTP", name), "755224 true");
}
assert(assets.get("/qr.js").includes("/vk-qr-license.txt"));
assert(assets.has("/vk-qr-license.txt"));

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
  const lang = content.match(/<html lang="([^"]+)"/)[1];
  const { prefix, dir } = locales.find((l) => l.lang === lang);
  assert(content.includes(`<html lang="${lang}" dir="${dir}">`), path);
  assert(title && !titles.has(lang + title), title);
  titles.add(lang + title);
  if (path !== "/404.html") {
    const route = path.slice(prefix.length);
    assert(path.startsWith(prefix + "/"), path);
    const english = assets.get(route);
    assert.deepEqual(headings(content), headings(english), path);
    assert.deepEqual(snippets(content), snippets(english), path);
    assert.match(content, /<meta name="description" content="[^"]+">/);
    const links = locales.map((l) => [l.lang, origin + l.prefix + route]);
    links.push(["x-default", origin + route]);
    assert.deepEqual(languageLinks(content), links, path);
    assert.deepEqual(languageLinks(sitemap.get(origin + path)), links, path);
    for (const l of locales)
      assert(
        content.includes(`href="${l.prefix + route}" hreflang="${l.lang}"`),
        path
      );
    for (const [, href] of content
      .match(/<article[\s\S]*?<\/article>/)[0]
      .matchAll(/href="(\/[^"]*)"/g)) {
      assert(!/[?&](secret|code|key)=/i.test(href), path);
      assert(
        href.startsWith(prefix + "/"),
        path + " points outside locale to " + href
      );
    }
    assert(
      content.includes('rel="canonical" href="' + origin + path + '"'),
      path
    );
    const alt = content.match(/type="text\/markdown" href="([^"]+)"/)[1];
    assert(assets.get(prefix + "/llms.txt").includes("(" + alt + ")"), alt);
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
for (const file of [
  "/",
  "/style.css",
  "/client.js",
  "/demo.js",
  "/tools.css",
  "/codes.js",
  "/qr.js"
])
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
      const quickStart = file === "docs/guides/index.md";
      for (const variant of quickStart ? versions : [versions[0]]) {
        const input = join(directory, examples.length + ".mts");
        const source = quickStart ? exampleFor(code.trimEnd(), variant) : code;
        writeFileSync(
          input,
          source.replaceAll('from "otp-io', 'from "' + variant.name)
        );
        const expected = [
          ...code.matchAll(/console\.log\(.*\); \/\/ (.+)/g)
        ].map((m) => m[1]);
        examples.push({ input, expected, file: file + " " + variant.version });
      }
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
