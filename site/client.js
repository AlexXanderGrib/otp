const find = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));

const { prefix, messages } = document.body.dataset;
const feedback = JSON.parse(messages);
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
      status.textContent = feedback.copied;
    } catch {
      status.textContent = feedback.manual;
    }
    setTimeout(() => (status.textContent = ""), 1800);
  };
}
const links = all("aside a[href^='#']");
const examples = all("[data-demo]");
if (examples.length) {
  const version = find("#example-version");
  const url = new URL(window.location.href);
  const selected = Array.from(version.options).find(
    (o) =>
      o.text.slice(1) === url.searchParams.get("version")?.replace(/^v/, "")
  );
  version.value = selected?.value ?? version.options[0].value;
  version.parentElement.hidden = false;
  const controls = document.createElement("div");
  controls.className = "switch";
  examples[0].before(controls);
  let mode = "TOTP";
  function update() {
    for (const block of all("[data-package]")) {
      block.hidden =
        block.dataset.package !== version.value ||
        (block.dataset.demo && block.dataset.demo !== mode);
    }
    for (const button of controls.children)
      button.setAttribute("aria-pressed", button.textContent === mode);
    track();
  }
  for (const name of ["TOTP", "HOTP"]) {
    const choice = document.createElement("button");
    choice.textContent = name;
    controls.append(choice);
    choice.onclick = () => {
      mode = name;
      update();
    };
  }
  version.onchange = () => {
    const current = new URL(window.location.href);
    if (version.selectedIndex === 0) current.searchParams.delete("version");
    else
      current.searchParams.set(
        "version",
        version.selectedOptions[0].text.slice(1)
      );
    window.history.replaceState(null, "", current);
    preserveSection();
    update();
  };
  for (const block of examples) {
    const run = block.querySelector(".run");
    run.hidden = false;
    run.onclick = async () => {
      const output = block.querySelector("output");
      run.disabled = true;
      output.textContent = feedback.running;
      try {
        const demo = await import("/demo.js");
        output.textContent = await demo.run(
          block.dataset.demo,
          block.dataset.package
        );
        run.lastChild.textContent = " " + feedback.again;
      } catch {
        output.textContent = feedback.failed;
      }
      run.disabled = false;
    };
  }
  update();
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
        label +
        (url.startsWith(prefix + "/api/")
          ? " · " + url.slice(prefix.length).split("/")[2]
          : "");
      return link;
    })
  );
  if (!found.length) results.textContent = feedback.empty;
}
input.oninput = match;
search.hidden = false;
search.onclick = async () => {
  dialog.showModal();
  input.select();
  try {
    if (!pages.length)
      pages = await (await fetch(prefix + "/search.json")).json();
    match();
  } catch {
    results.textContent = feedback.unavailable;
  }
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    for (const menu of all("header details[open]")) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  }
  if (
    !dialog.open &&
    !event.target.closest("input, textarea, select") &&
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
  for (const menu of all("header details[open]")) {
    if (!menu.contains(e.target)) menu.open = false;
  }
});
function preserveSection() {
  const version = new URL(window.location.href).searchParams.get("version");
  for (const a of all(".languages a")) {
    a.hash = window.location.hash;
    if (examples.length) {
      a.search =
        version && /^v?\d+\.\d+\.\d+$/.test(version)
          ? "?version=" + version
          : "";
    }
  }
}
preserveSection();
window.addEventListener("hashchange", preserveSection);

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
