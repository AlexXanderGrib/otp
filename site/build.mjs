import {
  readFileSync,
  writeFileSync,
  copyFileSync,
  mkdirSync,
  readdirSync,
  rmSync
} from "node:fs";
import { dirname, join, posix, sep } from "node:path";
import MarkdownIt from "markdown-it";
import hljs from "highlight.js/lib/core";
import typescript from "highlight.js/lib/languages/typescript";
import { build } from "vite";
import { createHash } from "node:crypto";
import { render, icon, themeScript } from "./template.mjs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const base = new URL(process.env.SITE_URL || pkg.homepage);
if (!/^https?:$/.test(base.protocol) || base.href !== base.origin + "/")
  throw Error("Expected a site origin");
const origin = base.origin;
const output = "site/output";
rmSync(output, { recursive: true, force: true });
function write(path, data) {
  const file = join(output, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}

const guides = {
  index: [
    "Quick start",
    "TOTP and HOTP in TypeScript for Node.js and browsers"
  ],
  totp: ["TOTP", "Generate and verify TOTP codes in TypeScript"],
  hotp: ["HOTP", "Generate and verify HOTP codes in TypeScript"],
  "google-authenticator": [
    "Google Authenticator",
    "Set up Google Authenticator with Node.js"
  ],
  uris: ["otpauth:// URIs", "Build and parse otpauth:// URIs in TypeScript"],
  runtimes: ["Node.js & Web Crypto", "Node.js and browser Web Crypto adapters"],
  troubleshooting: ["Troubleshooting", "Troubleshooting OTP verification"],
  migration: ["Migration from 1.2.x", "Upgrade otp-io from 1.2.x to 1.3.0"],
  "from-otplib": [
    "From otplib",
    "otplib vs otp-io: comparison and migration guide"
  ],
  "from-otpauth": [
    "From OTPAuth",
    "OTPAuth vs otp-io: comparison and migration guide"
  ]
};
const sources = [
  ...Object.keys(guides).map((key) => "guides/" + key + ".md"),
  ...readdirSync("docs/api", { recursive: true })
    .filter((p) => p.endsWith(".md"))
    .sort()
    .map((p) => "api/" + p.split(sep).join("/"))
];
const pages = new Map();
for (const file of sources) {
  const guide =
    file.startsWith("guides/") && guides[posix.basename(file, ".md")];
  const path =
    "/" +
    file
      .replace(/^guides\//, "")
      .replace(/(README|index)\.md$/, "")
      .replace(/\.md$/, "/")
      .toLowerCase();
  const mdPath = path === "/" ? "/index.md" : path.slice(0, -1) + ".md";
  let source = readFileSync("docs/" + file, "utf8").trim();
  if (path === "/api/")
    source = source.replace(
      "# OTP io",
      "# API reference\n\nExplore the otp-io classes, functions and types, or choose a crypto adapter for your runtime."
    );
  const heading = source.match(/^# (.+)$/m)[1];
  const title =
    guide?.[1] ??
    (path === "/api/"
      ? heading
      : heading + " · " + file.split("/")[1] + " API");
  const description = source
    .split(/^# .+$/m)[1]
    .trim()
    .split("\n\n")
    .find((p) => !p.startsWith("```") && !p.startsWith("#"));
  const plain = description
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/\s+/g, " ");
  const desc = plain.length > 170 ? plain.split(/(?<=\.) /)[0] : plain;
  pages.set(file, {
    path,
    mdPath,
    title,
    desc,
    source,
    label: guide?.[0] ?? heading,
    comparison: file.startsWith("guides/from-"),
    guide: !!guide
  });
}

hljs.registerLanguage("ts", typescript);
const md = new MarkdownIt();
const esc = md.utils.escapeHtml;
md.renderer.rules.fence = (tokens, i, options, env) => {
  const { content, info } = tokens[i];
  const code = content.trimEnd();
  const ts = info === "ts" || info === "js";
  const example = env.page.path === "/" && ts;
  const name = example
    ? code.includes("new TOTP")
      ? "TOTP"
      : "HOTP"
    : info === "js"
      ? "JavaScript"
      : "TypeScript";
  const highlighted = ts
    ? hljs.highlight(code, { language: "ts" }).value
    : esc(code);
  return `<div class="block ${ts ? "ts" : "shell"}"${example ? ' data-demo="' + name + '"' : ""}>
  ${ts && !example ? `<div class="caption">${name}</div>` : ""}
  <button hidden type="button" class="copy" aria-label="Copy code">${icon("copy")}<span role="status"></span></button>
  <pre tabindex="0"><code>${highlighted}</code></pre>${example ? `<div class="result"><span>${name} output</span><output>${name === "TOTP" ? "94287082" : "755224"} true</output><button type="button" hidden class="run">${icon("run")} Run</button></div>` : ""}</div>`;
};
md.renderer.rules.heading_open = (tokens, i, options, env) => {
  const tag = tokens[i].tag;
  const name = tokens[i + 1].content.replace(/~~/g, "");
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, "")
    .replaceAll(" ", "-");
  const count = env.ids.get(slug) ?? 0;
  env.ids.set(slug, count + 1);
  const id = count ? slug + "-" + count : slug;
  if (tag === "h2" || tag === "h3") env.toc.push({ id, name, tag });
  return `<${tag} id="${id}">${tag === "h1" ? "" : `<a class="anchor" href="#${id}" aria-label="Link to ${esc(name)}">#</a>`}`;
};

const search = [];
for (const [file, page] of pages) {
  const env = { page, toc: [], ids: new Map() };
  // Resolve TypeDoc and guide links before rendering, so plain text has the same targets.
  const source = page.source.replace(
    /\]\(([^):]+?\.md)(#[^)]*)?\)/g,
    (_, relative, anchor = "") => {
      const target = pages.get(posix.join(posix.dirname(file), relative));
      if (!target) throw Error(file + " links to " + relative);
      return "](" + origin + target.path + anchor + ")";
    }
  );
  page.markdown = source;
  write(page.mdPath, source + "\n");
  const content = md.render(source.replaceAll("](" + origin + "/", "](/"), env);
  search.push([
    page.label,
    page.path,
    page.desc,
    env.toc.map((t) => t.name).join(" ")
  ]);
  write(
    page.path + "index.html",
    render({ page, content, toc: env.toc, pages, origin, version: pkg.version })
  );
}
write(
  "/404.html",
  render({
    page: {
      path: "/404/",
      title: "Page not found",
      desc: "This documentation page could not be found."
    },
    content:
      '<h1>Page not found</h1><p>Check the address, return to the <a href="/">quick start</a> or browse the <a href="/api/">API reference</a>.</p>',
    toc: [],
    pages,
    origin,
    version: pkg.version
  })
);
write("/search.json", JSON.stringify(search));
const list = [...pages.values()];
const intro = `# otp-io\n\n> ${pkg.description}\n\nPackage version ${pkg.version}. Install with \`npm install otp-io\`. Examples use test inputs. Keep real enrollment secrets private.\n`;
const links = (group) =>
  group
    .map((p) => `- [${p.title}](${origin}${p.mdPath}): ${p.desc}`)
    .join("\n");
write(
  "/llms.txt",
  intro +
    `\n## Guides\n\n${links(list.filter((p) => p.guide))}\n\n## API\n\n${links(list.filter((p) => !p.guide))}\n\n## Optional\n\n- [Complete documentation](${origin}/llms-full.txt)\n- [Source](https://github.com/AlexXanderGrib/otp)\n`
);
write(
  "/llms-full.txt",
  intro +
    list
      .map((p) => `\n---\n\nSource: ${origin}${p.path}\n\n${p.markdown}\n`)
      .join("")
);
write(
  "/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map((p) => `<url><loc>${origin}${p.path}</loc></url>`).join("\n")}\n</urlset>\n`
);
write(
  "/robots.txt",
  `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`
);
for (const file of ["style.css", "client.js", "favicon.svg", "social.png"])
  copyFileSync("site/" + file, output + "/" + file);
const hash = createHash("sha256").update(themeScript).digest("base64");
write(
  "/_headers",
  readFileSync("site/_headers", "utf8").replace("THEME_HASH", hash)
);
const font = "node_modules/@fontsource-variable/inter/";
copyFileSync(
  font + "files/inter-latin-wght-normal.woff2",
  output + "/inter.woff2"
);
copyFileSync(font + "LICENSE", output + "/inter-license.txt");
await build({
  configFile: false,
  build: {
    outDir: output,
    emptyOutDir: false,
    lib: { entry: "site/demo.js", formats: ["es"], fileName: () => "demo.js" }
  }
});
console.log(`Built ${pages.size} pages for ${origin}`);
