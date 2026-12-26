import { toolPanel, toolMessages } from "./tool-ui.mjs";
import { locales, alternates } from "./i18n.mjs";
import MarkdownIt from "markdown-it";
const esc = new MarkdownIt().utils.escapeHtml;
// Run before CSS and body parsing so a saved preference wins on the first paint.
export const themeScript = `(() => {
  let theme;
  try { theme = localStorage.getItem("theme"); } catch {}
  if (theme !== "light" && theme !== "dark") {
    theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="color-scheme"]').content = theme;
})();`;
const paths = {
  globe:
    "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18",
  lock: "M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  copy: "M8 8h12v13H8z M15 5V3H3v13h2",
  run: "M6 4l13 8-13 8z",
  menu: "M3 6h18M3 12h18M3 18h18",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  moon: "M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z",
  file: "M5 3h9l5 5v13H5z M14 3v6h5M9 13h6m-6 4h5",
  link: "M6 18 18 6M7 6h11v11",
  book: "M12 6Q6 3 2 5v14q5-2 10 0 5-2 10 0V5q-5-2-10 1v13",
  code: "M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  list: "M4 6h16M4 12h11M4 18h14"
};
export const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
const repo = "https://github.com/AlexXanderGrib/otp";
export function render({
  page,
  content,
  toc,
  pages,
  origin,
  version,
  locale,
  t
}) {
  const { lang, dir, prefix, og, code } = locale;
  const label = (key) => esc(t(key));
  const switcher = locales
    .map(
      (l) =>
        `<a href="${l.prefix + page.route}" hreflang="${l.lang}" lang="${l.lang}" dir="${l.dir}"${l.code === code ? ' aria-current="page"' : ""}>${l.name}</a>`
    )
    .join("");
  const feedback = Object.fromEntries(
    Object.entries({
      copied: "Copied",
      manual: "Select manually",
      running: "Running…",
      again: "Run again",
      failed: "Check Web Crypto and your connection.",
      empty: "No matches",
      unavailable: "Search unavailable. Use the navigation links."
    }).map(([k, v]) => [k, t(v)])
  );
  if (page.tool) {
    Object.assign(feedback, toolMessages(page.tool, t));
    content = content.replace(
      "</p>",
      () => "</p>" + toolPanel(page.tool, label, icon)
    );
  }
  const list = [...pages.values()];
  const guides = list.filter((p) => p.guide);
  const api = list.filter((p) => !p.guide && p.route.split("/").length <= 4);
  const link = (p) =>
    `<a href="${p.path}"${p.path === page.path ? ' aria-current="page"' : ""}>${esc(p.label)}</a>`;
  const group = (name, items, symbol) =>
    `<section><strong>${icon(symbol)}${label(name)}</strong>${items.map(link).join("")}</section>`;
  const sidebar =
    group("Get started", guides.slice(0, 1), "book") +
    group(
      "2FA tools",
      guides.filter((p) => p.tool),
      "lock"
    ) +
    group(
      "Guides",
      guides.slice(1).filter((p) => !p.comparison && !p.tool),
      "list"
    ) +
    group(
      "Compare & migrate",
      guides.filter((p) => p.comparison),
      "link"
    ) +
    group("Reference", api, "code");
  const index = guides.indexOf(page);
  const prev = guides[index - 1],
    next = guides[index + 1] ?? api[0];
  const title = esc(page.title + " | otp-io");
  const canonical = origin + page.path;
  const desc = esc(page.desc);
  const application = page.tool
    ? JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: page.title,
        description: page.desc,
        url: canonical,
        inLanguage: lang,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        browserRequirements: "JavaScript, Web Crypto API",
        isAccessibleForFree: true
      }).replaceAll("<", "\\u003c")
    : "";
  const meta = page.mdPath
    ? `<link rel="canonical" href="${canonical}">
<link rel="alternate" type="text/markdown" href="${origin}${page.mdPath}">
${alternates(page.route)
  .map(
    ([lang, url]) =>
      `<link rel="alternate" hreflang="${lang}" href="${origin}${url}">`
  )
  .join("\n")}
<meta property="og:locale" content="${og}">
<meta property="og:url" content="${canonical}"><meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}"><meta property="og:type" content="website">
<meta property="og:image" content="${origin}/social.png"><meta property="og:image:alt" content="otp-io — ${label("TOTP and HOTP in TypeScript")}">
<meta name="twitter:card" content="summary_large_image">`
    : '<meta name="robots" content="noindex">';
  return `<!doctype html>
<html lang="${lang}" dir="${dir}"><head>
<meta charset="utf-8"><meta name="color-scheme" content="light dark">
<script>${themeScript}</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}">${meta}
${application ? `<script type="application/ld+json">${application}</script>` : ""}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
${page.tool ? `<link rel="stylesheet" href="/tools.css"><script type="module" src="/${page.tool}.js"></script>` : ""}
<script src="/client.js" defer></script>
</head><body data-prefix="${prefix}" data-messages="${esc(JSON.stringify(feedback))}">
<a class="skip" href="#main">${label("Skip to content")}</a>
<header><div class="bar">
<a class="brand" href="${prefix}/"><img alt="" src="/favicon.svg" width="34" height="34">otp-io</a>
<a class="version" href="${repo}/releases/tag/v${version}">v${version}</a>
<a class="top" href="${prefix}/" ${page.guide && !page.tool ? 'aria-current="true"' : ""}>${label("Guides")}</a>
<a class="top" href="${guides.find((p) => p.tool).path}" ${page.tool ? 'aria-current="true"' : ""}>${label("2FA tools")}</a>
<a class="top" href="${prefix}/api/" ${page.route.startsWith("/api/") ? 'aria-current="true"' : ""}>API</a>
<div class="spacer"></div>
<button id="search" aria-label="${label("Search documentation")}" hidden>${icon("search")}<span>${label("Search docs")}</span><kbd>/</kbd></button>
<a class="external" href="https://www.npmjs.com/package/otp-io">npm ${icon("link")}</a>
<a class="external" href="${repo}">GitHub ${icon("link")}</a>
<details class="languages" name="menus">
<summary aria-label="${label("Language")} · ${locale.name}" title="${label("Language")}">${icon("globe")}<bdi>${code.toUpperCase()}</bdi></summary>
<nav aria-label="${label("Language")}">${switcher}</nav>
</details>
<button id="theme" hidden aria-label="${label("Toggle dark mode")}">${icon("moon")}</button>
<details class="mobile" name="menus"><summary aria-label="${label("Navigation")}">${icon("menu")}</summary><nav aria-label="${label("Mobile navigation")}">${sidebar}<a href="${repo}">GitHub ↗</a><a href="https://www.npmjs.com/package/otp-io">npm ↗</a></nav></details>
</div></header>
<div class="layout">
<nav class="side" aria-label="${label("Documentation")}">${sidebar}</nav>
<main id="main">
<div class="eyebrow">${label(page.guide ? (index === 0 ? "Get started" : page.tool ? "2FA tools" : page.comparison ? "Compare & migrate" : "Guides") : "Documentation")}<span>/</span>${esc(page.label ?? "404")}</div>
<article${page.comparison ? ' class="comparison"' : ""}>${content}</article>
${page.mdPath ? `<div class="tools"><a href="${page.mdPath}">${icon("file")} ${label("View Markdown")}</a><a href="${prefix}/llms.txt">llms.txt</a></div>` : ""}
${page.guide ? `<nav class="pager" aria-label="${label("Adjacent pages")}">${prev ? `<a href="${prev.path}">${dir === "rtl" ? "→" : "←"} ${esc(prev.label)}</a>` : ""}<a href="${next.path}">${esc(next.label)} ${dir === "rtl" ? "←" : "→"}</a></nav>` : ""}
</main>
<aside>${toc.length ? `<strong>${icon("list")}${label("On this page")}</strong>${toc.map((t) => `<a class="${t.tag}" href="#${t.id}">${esc(t.name)}</a>`).join("")}` : ""}
${page.mdPath ? `<hr><a href="${page.mdPath}">${icon("file")} ${label("View Markdown")}</a><a href="${prefix}/llms.txt">${icon("code")} llms.txt</a>` : ""}</aside>
</div>
<dialog aria-label="${label("Search documentation")}"><form method="dialog"><input type="search" placeholder="${label("Search guides and API…")}" aria-label="${label("Search")}" autofocus><button>${label("Close")}</button></form><div id="matches"></div></dialog>
</body></html>`;
}
