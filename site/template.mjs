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
export function render({ page, content, toc, pages, origin, version }) {
  const list = [...pages.values()];
  const guides = list.filter((p) => p.guide);
  const api = list.filter((p) => !p.guide && p.path.split("/").length <= 4);
  const link = (p) =>
    `<a href="${p.path}"${p.path === page.path ? ' aria-current="page"' : ""}>${esc(p.label)}</a>`;
  const group = (name, items, symbol) =>
    `<section><strong>${icon(symbol)}${name}</strong>${items.map(link).join("")}</section>`;
  const sidebar =
    group("Get started", guides.slice(0, 1), "book") +
    group(
      "Guides",
      guides.slice(1).filter((p) => !p.comparison),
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
  const meta = page.mdPath
    ? `<link rel="canonical" href="${canonical}">
<link rel="alternate" type="text/markdown" href="${origin}${page.mdPath}">
<meta property="og:url" content="${canonical}"><meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}"><meta property="og:type" content="website">
<meta property="og:image" content="${origin}/social.png"><meta property="og:image:alt" content="otp-io — TOTP and HOTP in TypeScript">
<meta name="twitter:card" content="summary_large_image">`
    : '<meta name="robots" content="noindex">';
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="color-scheme" content="light dark">
<script>${themeScript}</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}">${meta}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css"><script src="/client.js" defer></script>
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="bar">
<a class="brand" href="/"><img alt="" src="/favicon.svg" width="34" height="34">otp-io</a>
<a class="version" href="${repo}/releases/tag/v${version}">v${version}</a>
<a class="top" href="/" ${page.guide ? 'aria-current="true"' : ""}>Guides</a>
<a class="top" href="/api/" ${page.path.startsWith("/api/") ? 'aria-current="true"' : ""}>API</a>
<div class="spacer"></div>
<button id="search" aria-label="Search documentation" hidden>${icon("search")}<span>Search docs</span><kbd>/</kbd></button>
<a class="external" href="https://www.npmjs.com/package/otp-io">npm ${icon("link")}</a>
<a class="external" href="${repo}">GitHub ${icon("link")}</a>
<button id="theme" hidden aria-label="Toggle dark mode">${icon("moon")}</button>
<details class="mobile"><summary aria-label="Navigation">${icon("menu")}</summary><nav aria-label="Mobile navigation">${sidebar}<a href="${repo}">GitHub ↗</a><a href="https://www.npmjs.com/package/otp-io">npm ↗</a></nav></details>
</div></header>
<div class="layout">
<nav class="side" aria-label="Documentation">${sidebar}</nav>
<main id="main">
<div class="eyebrow">${page.guide ? (index === 0 ? "Get started" : page.comparison ? "Compare & migrate" : "Guides") : "Documentation"}<span>/</span>${esc(page.label ?? "404")}</div>
<article${page.comparison ? ' class="comparison"' : ""}>${content}</article>
${page.mdPath ? `<div class="tools"><a href="${page.mdPath}">${icon("file")} View Markdown</a><a href="/llms.txt">llms.txt</a></div>` : ""}
${page.guide ? `<nav class="pager" aria-label="Adjacent pages">${prev ? `<a href="${prev.path}">← ${esc(prev.label)}</a>` : ""}<a href="${next.path}">${esc(next.label)} →</a></nav>` : ""}
</main>
<aside>${toc.length ? `<strong>${icon("list")}On this page</strong>${toc.map((t) => `<a class="${t.tag}" href="#${t.id}">${esc(t.name)}</a>`).join("")}` : ""}
${page.mdPath ? `<hr><a href="${page.mdPath}">${icon("file")} View Markdown</a><a href="/llms.txt">${icon("code")} llms.txt</a>` : ""}</aside>
</div>
<dialog aria-label="Search documentation"><form method="dialog"><input type="search" placeholder="Search guides and API…" aria-label="Search" autofocus><button>Close</button></form><div id="matches"></div></dialog>
</body></html>`;
}
