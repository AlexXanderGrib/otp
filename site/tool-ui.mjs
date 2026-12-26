// Static controls. No form actions, query strings or remote scripts.
export function toolPanel(kind, label, icon) {
  const isQR = kind === "qr";
  const button = (id, key, style = "") =>
    `<button type="button" id="${id}" class="${style}">${label(key)}</button>`;
  const privateInput =
    'autocomplete="off" spellcheck="false" autocapitalize="off" autocorrect="off" translate="no"';
  const settings = `<details class="params">
 <summary>${label(isQR ? "Settings" : "Options for bare keys")}</summary>
 <div class="fields">
 <label>${label("Algorithm")}<select id="algo" dir="ltr"><option value="sha1">SHA-1</option><option value="sha256">SHA-256</option><option value="sha512">SHA-512</option></select></label>
 <label>${label("Digits")}<select id="digits"><option>6</option><option>8</option></select></label>
 <label id="period-field">${label("Period (seconds)")}<input type="number" id="period" min="1" max="86400" step="1" value="30" required></label>
 ${isQR ? `<label id="counter-field" hidden>${label("Counter")}<input type="number" id="counter" min="0" step="1" value="0" required></label>` : ""}
 </div></details>`;
  const status = `<div id="tool-error" role="alert"></div>`;
  const codes = `<div id="key-editor">
 <label for="keys">${label("Base32 key or TOTP link")}</label>
 <textarea id="keys" rows="2" maxlength="50000" dir="ltr" ${privateInput} placeholder="JBSW Y3DP EHPK 3PXP" aria-describedby="key-help"></textarea>
 <div class="hint" id="key-help">${label("One per line, up to 50. Only use keys you own.")}</div>
 ${settings}
 ${button("submit-keys", "Get codes", "primary")}
 </div>
 <button id="edit" hidden>${label("Edit keys")}</button>
 ${status}
 <div id="results" hidden>
 <div class="result-tools"><strong>${label("Current code")}</strong>${button("copy-all", "Copy all")}</div>
 <div id="codes"></div>
 </div>
 <template id="row"><div class="code-row">
 <span class="line" dir="ltr"></span><span class="otp" dir="ltr"></span>
 <span class="clock"><progress aria-label="${label("Seconds remaining")}"></progress><bdi></bdi></span>
 <button type="button" aria-label="${label("Copy code")}" title="${label("Copy code")}">${icon("copy")}</button>
 </div></template>`;
  const qr = `<div class="qr-layout">
 <div class="qr-controls">
 <div class="mode" dir="ltr"><button type="button" aria-pressed="true" id="totp">TOTP</button><button type="button" aria-pressed="false" id="hotp">HOTP</button></div>
 <label>${label("Issuer")}<input dir="auto" id="issuer" maxlength="80" placeholder="Example" ${privateInput}></label>
 <label>${label("Account")}<input dir="auto" id="account" maxlength="120" placeholder="alice@example.org" ${privateInput}></label>
 <label for="secret">${label("Base32 secret")}</label>
 <div class="private-value"><input dir="ltr" id="secret" type="password" maxlength="512" placeholder="Base32" ${privateInput}>${button("reveal", "Show")}</div>
 <div class="key-actions">${button("generate", "Generate key", "primary")}${button("copy-key", "Copy key")}</div>
 </div>
 <div class="preview">
 <div class="qr-square"><img id="qr" width="512" height="512" alt="${label("QR preview")}" hidden><span id="qr-empty">${label("QR preview")}</span></div>
 <a id="download" download="otp-setup.svg" hidden>${icon("download")} ${label("Download SVG")}</a>
 </div></div>
 ${settings}
 ${status}
 <div id="setup" hidden><label for="uri">${label("Setup link")}</label>
 <div class="private-value"><input id="uri" dir="ltr" type="password" readonly ${privateInput}>${button("copy-link", "Copy link")}</div></div>`;
  return `<noscript><p>${label("This tool needs JavaScript. The instructions and code examples below work without it.")}</p></noscript>
 <div class="widget" id="widget" hidden>
 <div class="widget-head"><span>${icon("lock")}${label("Runs locally")}</span>
 ${button("example", "Use example")}${button("clear", "Clear")}</div>
 <div class="widget-body">
 <div id="demo-note">${label("Public example. Never use this key for a real account.")}</div>
 ${isQR ? qr : codes}
 <div class="hint privacy">${label(isQR ? "The QR code and link both contain the secret. Keep them private." : "Your keys stay in this tab. Clear them when finished.")}</div>
 <span id="notice" role="status"></span>
 </div></div>`;
}

export function toolMessages(kind, t) {
  const specific =
    kind === "qr"
      ? {
          show: "Show",
          hide: "Hide",
          names: "Enter an issuer and account without colons.",
          badKey: "Enter a valid Base32 key or generate one.",
          long: "The link is too long for a QR code. Shorten the labels."
        }
      : {
          invalid: "Invalid Base32 key or TOTP link.",
          hotp: "This link uses HOTP. Enter a TOTP link instead.",
          limit: "Enter between 1 and 50 keys.",
          time: "Seconds remaining"
        };
  return Object.fromEntries(
    Object.entries({
      ...specific,
      settings: "Check the period or counter."
    }).map(([k, v]) => [k, t(v)])
  );
}
