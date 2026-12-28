import { versions, exampleFor } from "./examples.mjs";
import { translateMarkdown, locales, alternates } from "./i18n.mjs";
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
const extract = process.argv.includes("--messages");
if (!extract) rmSync(output, { recursive: true, force: true });
function write(path, data) {
  if (extract) return;
  const file = join(output, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}

const guides = {
  index: [
    "Quick start",
    "TOTP and HOTP in TypeScript for Node.js and browsers"
  ],
  "2fa-generator": [
    "2FA codes",
    "2FA Code Generator – Live TOTP from a Base32 Key"
  ],
  "otpauth-qr-code": [
    "2FA QR codes",
    "2FA QR Code Generator for Google Authenticator – TOTP & HOTP"
  ],
  totp: ["TOTP", "Generate and verify TOTP codes in TypeScript"],
  hotp: ["HOTP", "Generate and verify HOTP codes in TypeScript"],
  "google-authenticator": [
    "Google Authenticator",
    "Set up Google Authenticator with Node.js"
  ],
  "passport-totp": [
    "Passport.js + TOTP",
    "Add TOTP 2FA to Passport.js sign-in with Express"
  ],
  uris: ["otpauth:// URIs", "Build and parse otpauth:// URIs in TypeScript"],
  runtimes: ["Node.js & Web Crypto", "Node.js and browser Web Crypto adapters"],
  troubleshooting: ["Troubleshooting", "Troubleshooting OTP verification"],
  migration: ["Migration", "Upgrade otp-io from 1.2.x to 2.0.0"],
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
const templates = new Map();
const md = new MarkdownIt();
const esc = md.utils.escapeHtml;
for (const file of sources) {
  const guide =
    file.startsWith("guides/") && guides[posix.basename(file, ".md")];
  const tool = {
    "guides/2fa-generator.md": "codes",
    "guides/otpauth-qr-code.md": "qr"
  }[file];
  const route =
    (tool ? "/tools/" : "/") +
    file
      .replace(/^guides\//, "")
      .replace(/(README|index)\.md$/, "")
      .replace(/\.md$/, "/")
      .toLowerCase();

  let source = readFileSync("docs/" + file, "utf8").trim();
  if (route === "/api/")
    source = source.replace(
      "# OTP io",
      "# API reference\n\nExplore the otp-io classes, functions and types, or choose a crypto adapter for your runtime."
    );
  // All languages share the established English fragment IDs.
  const headings = [...source.matchAll(/^#{1,6} (.+)$/gm)].map((m) =>
    m[1].replace(/~~/g, "")
  );
  templates.set(file, { route, source, headings, guide, tool });
}

function localize(locale, t) {
  const pages = new Map();
  for (const [file, template] of templates) {
    const { route, headings, guide } = template;
    const path = locale.prefix + route;
    const mdPath =
      locale.prefix +
      (route === "/" ? "/index.md" : route.slice(0, -1) + ".md");
    const source = translateMarkdown(template.source, t);
    const heading = source.match(/^# (.+)$/m)[1];
    const title = guide
      ? t(guide[1])
      : route === "/api/"
        ? heading
        : file.endsWith("README.md")
          ? heading + " · " + t("API reference")
          : heading + " · " + file.split("/")[1] + " API";
    const description = source
      .split(/^# .+$/m)[1]
      .trim()
      .split("\n\n")
      .find((p) => !p.startsWith("```") && !p.startsWith("#"));
    const plain = description
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`*]/g, "")
      .replace(/\s+/g, " ");
    const desc =
      plain.length > 170
        ? plain.split(/(?<=\.)\s+|(?<=[。।！])\s*/u).filter(Boolean)[0]
        : plain;
    pages.set(file, {
      path,
      route,
      tool: template.tool,
      headings,
      mdPath,
      title,
      desc,
      source,
      label: guide
        ? ["TOTP", "HOTP", "Google Authenticator", "otpauth:// URIs"].includes(
            guide[0]
          )
          ? guide[0]
          : route === "/migration/"
            ? t("Migration") + " · 1.2 → 2.0"
            : t(guide[0])
        : heading,
      comparison: file.startsWith("guides/from-") || route === "/migration/",
      guide: !!guide
    });
  }

  return pages;
}

hljs.registerLanguage("ts", typescript);
md.renderer.rules.fence = (tokens, i, options, env) => {
  const { content, info } = tokens[i];
  const code = content.trimEnd();
  const ts = info === "ts" || info === "js";
  const shell = info === "sh";
  const example = env.page.route === "/" && ts;
  const name = example
    ? code.includes("new TOTP")
      ? "TOTP"
      : "HOTP"
    : info === "js"
      ? "JavaScript"
      : "TypeScript";
  const versioned = env.page.route === "/" && (shell || ts);
  const selector =
    versioned && shell
      ? `<div class="example-version" hidden><label for="example-version">${esc(env.t("Package version"))}</label>
        <select id="example-version" dir="ltr">${versions
          .map(
            ({ version, name }) =>
              `<option value="${name}">v${version}</option>`
          )
          .join("")}</select>
        <a href="${env.page.path}migration/">${esc(env.t("Upgrade otp-io from 1.2.x to 2.0.0"))}</a></div>`
      : "";
  function block(code, variant) {
    const highlighted = ts
      ? hljs.highlight(code, { language: "ts" }).value
      : esc(code);
    return `<div class="block ${shell ? "shell" : "ts"}"${variant ? ` data-package="${variant.name}"${variant === versions[0] ? "" : " hidden"}` : ""}${example ? ' data-demo="' + name + '"' : ""}>
  ${!shell && !example ? `<div class="caption">${ts ? name : "otpauth://"}</div>` : ""}
  <button hidden type="button" class="copy" aria-label="${esc(env.t("Copy code"))}">${icon("copy")}<span role="status"></span></button>
  <pre tabindex="0"><code>${highlighted}</code></pre>${example ? `<div class="result"><span>${name} ${esc(env.t("Result"))}</span><output>${name === "TOTP" ? "94287082" : "755224"} true</output><button type="button" hidden class="run">${icon("run")} ${esc(env.t("Run"))}</button></div>` : ""}</div>`;
  }
  return versioned
    ? selector + versions.map((v) => block(exampleFor(code, v), v)).join("")
    : block(code);
};
md.renderer.rules.heading_open = (tokens, i, options, env) => {
  const tag = tokens[i].tag;
  const name = tokens[i + 1].content.replace(/~~|`/g, "");
  const slug = env.page.headings[env.heading++]
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, "")
    .replaceAll(" ", "-");
  const count = env.ids.get(slug) ?? 0;
  env.ids.set(slug, count + 1);
  const id = count ? slug + "-" + count : slug;
  if (tag === "h2" || tag === "h3") env.toc.push({ id, name, tag });
  return `<${tag} id="${id}">${tag === "h1" ? "" : `<a class="anchor" href="#${id}" aria-label="${esc(env.t("Link to"))} ${esc(name)}">#</a>`}`;
};

const catalog = new Set();
const urls = [];
for (const locale of locales) {
  const { prefix, code } = locale;
  if (extract && code !== "en") continue;
  const messages =
    code === "en"
      ? null
      : JSON.parse(readFileSync("site/locales/" + code + ".json", "utf8"));
  const t = (key) => {
    if (!messages) {
      catalog.add(key);
      return key;
    }
    if (!Object.hasOwn(messages, key) || !messages[key]?.trim())
      throw Error("Missing " + code + " translation: " + key);
    return messages[key];
  };
  const pages = localize(locale, t);
  const shared = { pages, origin, version: pkg.version, locale, t };
  const search = [];
  for (const [file, page] of pages) {
    const env = { page, t, toc: [], ids: new Map(), heading: 0 };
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
    const content = md.render(
      source.replaceAll("](" + origin + "/", "](/"),
      env
    );
    if (env.heading !== page.headings.length)
      throw Error("Heading mismatch: " + page.path);
    urls.push(page);
    search.push([
      page.label,
      page.path,
      page.desc,
      [
        page.title,
        page.comparison ? t("Compare & migrate") : "",
        ...env.toc.map((t) => t.name)
      ].join(" ")
    ]);
    write(
      page.path + "index.html",
      render({ page, content, toc: env.toc, ...shared })
    );
  }
  if (!prefix)
    write(
      "/404.html",
      render({
        page: {
          path: "/404/",
          route: "/",
          title: "Page not found",
          desc: "This documentation page could not be found."
        },
        content:
          '<h1>Page not found</h1><p>Check the address, return to the <a href="/">quick start</a> or browse the <a href="/api/">API reference</a>.</p>',
        toc: [],
        ...shared
      })
    );
  write(prefix + "/search.json", JSON.stringify(search));
  const list = [...pages.values()];
  const intro = `# otp-io\n\n> ${prefix ? pages.get("guides/index.md").desc : pkg.description}\n\n${t("Package version")} ${pkg.version} · \`npm install otp-io\`\n\n${t("Examples use test inputs. Keep real enrollment secrets private.")}\n`;
  const links = (group) =>
    group
      .map((p) => `- [${p.title}](${origin}${p.mdPath}): ${p.desc}`)
      .join("\n");
  const languageLinks = locales
    .map((l) => `- [${l.name}](${origin}${l.prefix}/llms.txt)`)
    .join("\n");
  write(
    prefix + "/llms.txt",
    intro +
      `\n## ${t("2FA tools")}\n\n${links(list.filter((p) => p.tool))}\n\n## ${t("Guides")}\n\n${links(list.filter((p) => p.guide && !p.tool))}\n\n## API\n\n${links(list.filter((p) => !p.guide))}\n\n## ${t("Language")}\n\n${languageLinks}\n\n## ${t("Optional")}\n\n- [${t("Complete documentation")}](${origin}${prefix}/llms-full.txt)\n- [${t("Source")}](https://github.com/AlexXanderGrib/otp)\n`
  );
  write(
    prefix + "/llms-full.txt",
    intro +
      list
        .map(
          (p) =>
            `\n---\n\n${t("Source")}: ${origin}${p.path}\n\n${p.markdown}\n`
        )
        .join("")
  );
}
if (extract) {
  const target = "node_modules/.cache/otp-io-messages.json";
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(
    target,
    JSON.stringify(
      Object.fromEntries([...catalog].map((k) => [k, ""])),
      null,
      2
    ) + "\n"
  );
  console.log("English source strings exported to " + target);
  process.exit(0);
}
write(
  "/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls
    .map(
      (p) =>
        `<url><loc>${origin}${p.path}</loc>\n${alternates(p.route)
          .map(
            ([lang, path]) =>
              `<xhtml:link rel="alternate" hreflang="${lang}" href="${origin}${path}"/>`
          )
          .join("\n")}\n</url>`
    )
    .join("\n")}\n</urlset>\n`
);
write(
  "/robots.txt",
  `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`
);
for (const file of [
  "style.css",
  "tools.css",
  "client.js",
  "favicon.svg",
  "social.png"
])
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
copyFileSync(
  "node_modules/@vkontakte/vk-qr/LICENSE",
  output + "/vk-qr-license.txt"
);
await build({
  configFile: false,
  build: {
    outDir: output,
    emptyOutDir: false,
    lib: {
      entry: { demo: "site/demo.js", codes: "site/codes.js", qr: "site/qr.js" },
      formats: ["es"],
      fileName: (_, name) => name + ".js"
    },
    rolldownOptions: {
      output: {
        banner: (chunk) =>
          chunk.name === "qr"
            ? "/*! @vkontakte/vk-qr · Copyright (c) 2019-present, VK LLC. MIT license /vk-qr-license.txt */"
            : ""
      }
    }
  }
});
console.log(`Built ${urls.length} pages for ${origin}`);
