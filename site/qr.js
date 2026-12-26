import {
  exportKey,
  generateKey,
  getKeyUri,
  HmacKeyLength,
  importKey,
  parseKeyUri
} from "otp-io";
import { randomBytes } from "otp-io/crypto-web";
import { createQR } from "@vkontakte/vk-qr";
import {
  get,
  messages,
  sample,
  normalize,
  options,
  copy,
  start
} from "./tool-common.js";

const secret = get("secret");
const issuer = get("issuer");
const account = get("account");
const image = get("qr");
const download = get("download");
const link = get("uri");
const error = get("tool-error");
let timer;
let imageURL;
let type;
function mode(value) {
  type = value;
  for (const id of ["hotp", "totp"])
    get(id).setAttribute("aria-pressed", id === type);
  get("period-field").hidden = type !== "totp";
  get("counter-field").hidden = type !== "hotp";
}
function reveal(show) {
  secret.type = link.type = show ? "text" : "password";
  get("reveal").textContent = show ? messages.hide : messages.show;
}
function invalidate() {
  clearTimeout(timer);
  if (imageURL) URL.revokeObjectURL(imageURL);
  imageURL = null;
  image.removeAttribute("src");
  download.removeAttribute("href");
  image.hidden = download.hidden = get("setup").hidden = true;
  get("qr-empty").hidden = false;
  link.value = "";
  error.textContent = "";
  get("copy-key").disabled = true;
  get("demo-note").hidden = normalize(secret.value).toUpperCase() !== sample;
}
function draw() {
  const name = account.value.trim();
  const service = issuer.value.trim();
  const value = normalize(secret.value);
  const settings = options();
  let key;
  try {
    key = importKey(value);
    get("copy-key").disabled = false;
  } catch {
    error.textContent = messages.badKey;
    return;
  }
  if (!name || !service || name.includes(":") || service.includes(":")) {
    error.textContent = messages.names;
    return;
  }
  const movingFactor = type === "totp" ? get("period") : get("counter");
  if (
    !movingFactor.validity.valid ||
    !Number.isSafeInteger(movingFactor.valueAsNumber)
  ) {
    error.textContent = messages.settings;
    return;
  }
  try {
    const uri = getKeyUri({
      type,
      issuer: service,
      name,
      secret: key,
      algorithm: settings.algorithm,
      digits: settings.digits,
      ...(type === "hotp"
        ? { counter: movingFactor.valueAsNumber }
        : { stepSeconds: settings.stepSeconds })
    });
    const parsed = parseKeyUri(uri);
    if (parsed.name !== name || parsed.issuer !== service) throw Error();
    const svg = createQR(uri, {
      qrSize: 512,
      ecc: 1,
      isShowBackground: true,
      backgroundPadding: 52,
      backgroundRadius: 0
    });
    // Render as an image. Neither the URI nor generated SVG becomes page markup.
    imageURL = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    image.src = imageURL;
    download.href = imageURL;
    link.value = uri;
    image.hidden = download.hidden = get("setup").hidden = false;
    get("qr-empty").hidden = true;
  } catch {
    error.textContent = messages.long;
  }
}
function update() {
  invalidate();
  if (secret.value || issuer.value || account.value)
    timer = setTimeout(draw, 180);
}
get("widget").oninput = update;
for (const id of ["totp", "hotp"])
  get(id).onclick = () => {
    mode(id);
    update();
  };
get("generate").onclick = () => {
  invalidate();
  try {
    secret.value = exportKey(
      generateKey(randomBytes, HmacKeyLength[options().algorithm])
    );
    reveal(false);
    get("demo-note").hidden = true;
    draw();
  } catch {
    error.textContent = messages.failed;
  }
};
get("reveal").onclick = () => reveal(secret.type === "password");
get("copy-link").onclick = () => copy(link.value);
get("copy-key").onclick = () => copy(normalize(secret.value));
for (const field of [secret, issuer, account, link])
  field.onfocus = () => field.select();

start((demo) => {
  mode("totp");
  reveal(false);
  get("counter").value = "0";
  issuer.value = demo ? "Example" : "";
  account.value = demo ? "alice" : "";
  secret.value = demo ? sample : "";
  invalidate();
  if (demo) draw();
}, "issuer");
