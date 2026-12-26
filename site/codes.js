import { importKey, parseKeyUri, totp } from "otp-io";
import { hmac } from "otp-io/crypto-web";
import {
  get,
  messages,
  sample,
  normalize,
  options,
  copy,
  start
} from "./tool-common.js";

const input = get("keys");
const results = get("results");
const all = get("copy-all");
let rows = [];
let timer;

function reset() {
  clearTimeout(timer);
  rows = [];
  get("codes").replaceChildren();
  get("key-editor").hidden = false;
  get("edit").hidden = true;
  get("tool-error").textContent = "";
  get("demo-note").hidden = !normalize(input.value)
    .toUpperCase()
    .includes(sample);
  results.hidden = true;
}
function fail(row, reason) {
  row.element.classList.add("invalid");
  row.output.textContent = reason;
  row.options = null;
  row.code = "";
  row.button.disabled = true;
}

function add(value, index) {
  const element = get("row").content.firstElementChild.cloneNode(true);
  const button = element.querySelector("button");
  const row = {
    element,
    button,
    output: element.querySelector(".otp"),
    code: ""
  };
  element.querySelector(".line").textContent = "#" + (index + 1);
  button.disabled = true;
  button.onclick = () => copyCurrent([row]);
  get("codes").append(element);
  try {
    row.options = /^otpauth:\/\//i.test(value)
      ? parseKeyUri(value)
      : { ...options(), secret: importKey(normalize(value)) };
    if (row.options.type === "hotp") fail(row, messages.hotp);
    else if (!Number.isSafeInteger(row.options.stepSeconds))
      fail(row, messages.settings);
  } catch {
    fail(row, messages.invalid);
  }
  return row;
}

function step(row, time) {
  return Math.floor(time / 1000 / row.options.stepSeconds);
}
function fresh(row, time) {
  return row.code && row.options && row.step === step(row, time);
}
function copyCurrent(items) {
  const time = Date.now();
  if (items.every((row) => fresh(row, time)))
    copy(items.map((row) => row.code).join("\n"));
  else tick();
}

async function refresh(row, now) {
  if (!row.options) return;
  const period = row.options.stepSeconds;
  const remaining = period - (Math.floor(now / 1000) % period);
  const clock = row.element.querySelector("progress");
  clock.max = period;
  clock.value = remaining;
  clock.setAttribute("aria-valuetext", messages.time + " " + remaining);
  row.element.querySelector("bdi").textContent = remaining + "s";
  if (fresh(row, now)) return;
  row.code = "";
  row.output.textContent = "…";
  row.button.disabled = true;
  all.disabled = true;
  const current = step(row, now);
  try {
    const next = await totp(hmac, { ...row.options, now: new Date(now) });
    if (current !== step(row, Date.now())) return;
    row.step = current;
    row.code = next;
    row.output.textContent = next;
    row.button.disabled = false;
  } catch {
    fail(row, messages.failed);
  }
}

// A new input or Clear invalidates any pending Web Crypto operation.
let revision = 0;
async function tick() {
  clearTimeout(timer);
  const batch = rows;
  const id = ++revision;
  if (!batch.length) return;
  const now = Date.now();
  await Promise.all(batch.map((row) => refresh(row, now)));
  if (batch !== rows || id !== revision) return;
  all.disabled = !batch.every((row) => fresh(row, Date.now()));
  if (batch.some((row) => row.options))
    timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
}

function run() {
  reset();
  const values = input.value
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim());
  if (!values[0] || values.length > 50) {
    get("tool-error").textContent = messages.limit;
    return;
  }
  if (
    !get("period").validity.valid &&
    values.some((line) => !/^otpauth:\/\//i.test(line))
  ) {
    get("tool-error").textContent = messages.settings;
    return;
  }
  rows = values.map(add);
  const hide = input.value !== sample && rows.every((row) => row.options);
  get("key-editor").hidden = hide;
  get("edit").hidden = !hide;
  all.hidden = rows.length < 2;
  all.disabled = true;
  results.hidden = false;
  tick();
}
get("submit-keys").onclick = run;
all.onclick = () => copyCurrent(rows);
get("edit").onclick = () => {
  reset();
  input.focus();
};
get("key-editor").oninput = reset;
input.onfocus = () => {
  if (input.value === sample) input.select();
};
input.onkeydown = (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    run();
  }
};
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});
start((demo) => {
  input.value = demo ? sample : "";
  reset();
  if (demo) run();
}, "keys");
