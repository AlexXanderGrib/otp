const find = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));

const theme = find("#theme");
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", dark);
  find('meta[name="color-scheme"]').content =
    document.documentElement.dataset.theme;
}
theme.hidden = false;
setTheme(document.documentElement.dataset.theme === "dark");
theme.onclick = () => {
  setTheme(document.documentElement.dataset.theme !== "dark");
  try {
    localStorage.setItem("theme", document.documentElement.dataset.theme);
  } catch {}
};

for (const button of all(".copy")) {
  button.hidden = false;
  button.onclick = async () => {
    const status = button.querySelector("span");
    try {
      await navigator.clipboard.writeText(
        button.nextElementSibling.textContent
      );
      status.textContent = "Copied";
    } catch {
      status.textContent = "Select manually";
    }
    setTimeout(() => (status.textContent = ""), 1800);
  };
}
const examples = all("[data-demo]");
if (examples.length) {
  const controls = document.createElement("div");
  controls.className = "switch";
  examples[0].before(controls);
  for (const block of examples) {
    const choice = document.createElement("button");
    choice.textContent = block.dataset.demo;
    controls.append(choice);
    choice.onclick = () => {
      for (const b of examples) b.hidden = b !== block;
      for (const c of controls.children)
        c.setAttribute("aria-pressed", c === choice);
    };

    const run = block.querySelector(".run");
    run.hidden = false;
    run.onclick = async () => {
      const output = block.querySelector("output");
      run.disabled = true;
      output.textContent = "Running…";
      try {
        const demo = await import("/demo.js");
        output.textContent = await demo.run(block.dataset.demo);
        run.lastChild.textContent = " Run again";
      } catch {
        output.textContent = "Check Web Crypto and your connection.";
      }
      run.disabled = false;
    };
  }
  controls.firstChild.click();
}

const dialog = find("dialog");
const search = find("#search");
const input = dialog.querySelector("input");
const results = find("#matches");
let pages = [];
function match() {
  const words = input.value.toLowerCase().trim().split(/\s+/);
  const found = pages.filter((p) =>
    words.every((w) => p.join(" ").toLowerCase().includes(w))
  );
  results.replaceChildren(
    ...found.map(([label, url]) => {
      const link = document.createElement("a");
      link.href = url;
      link.textContent =
        label + (url.startsWith("/api/") ? " · " + url.split("/")[2] : "");
      return link;
    })
  );
  if (!found.length) results.textContent = "No matches";
}
input.oninput = match;
search.hidden = false;
search.onclick = async () => {
  dialog.showModal();
  input.select();
  try {
    if (!pages.length) pages = await (await fetch("/search.json")).json();
    match();
  } catch {
    results.textContent = "Search unavailable. Use the navigation links.";
  }
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") find(".mobile").open = false;
  if (
    !dialog.open &&
    (event.key === "/" ||
      ((event.ctrlKey || event.metaKey) && event.key === "k"))
  ) {
    event.preventDefault();
    search.click();
  }
  if (
    dialog.open &&
    event.key === "Enter" &&
    document.activeElement === input
  ) {
    event.preventDefault();
    results.firstElementChild?.click();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("summary")) find(".mobile").open = false;
});
const links = all("aside a[href^='#']");
function track() {
  const current =
    links
      .filter(
        (a) =>
          document.getElementById(a.hash.slice(1)).getBoundingClientRect()
            .top <= 120
      )
      .at(-1) ?? links[0];
  for (const link of links) link.classList.toggle("active", link === current);
}
window.addEventListener("scroll", track, { passive: true });
track();
