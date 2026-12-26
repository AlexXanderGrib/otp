export const get = (id) => document.getElementById(id);
export const messages = JSON.parse(document.body.dataset.messages);
export const sample = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
export const normalize = (value) => value.replace(/\s/g, "");
export function options() {
  return {
    algorithm: get("algo").value,
    digits: Number(get("digits").value),
    stepSeconds: get("period").valueAsNumber
  };
}

let noticeTimer;
export async function copy(value) {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    get("notice").textContent = messages.copied;
  } catch {
    get("notice").textContent = messages.manual;
  }
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (get("notice").textContent = ""), 1800);
}

export function start(reset, focus) {
  function clear(demo) {
    get("notice").textContent = "";
    get("tool-error").textContent = "";
    get("demo-note").hidden = !demo;
    get("algo").value = "sha1";
    get("digits").value = "6";
    get("period").value = "30";
    get("widget").querySelector(".params").open = false;
    reset(demo);
  }
  get("clear").onclick = () => {
    clear(false);
    get(focus).focus();
  };
  get("example").onclick = () => clear(true);
  window.addEventListener("pagehide", () => clear(false));
  clear(true);
  get("widget").hidden = false;
}
