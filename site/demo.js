import { TOTP, HOTP, importKey } from "otp-io";

async function legacy(name) {
  if (name === "otp-io-12")
    return Promise.all([import("otp-io-12"), import("otp-io-12/crypto-web")]);
  return Promise.all([import("otp-io-13"), import("otp-io-13/crypto-web")]);
}

export async function run(mode, name) {
  const key = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  const time = mode === "TOTP";
  const options = time ? { digits: 8, now: new Date(59000) } : { counter: 0 };
  let token;
  if (name === "otp-io") {
    const Token = time ? TOTP : HOTP;
    token = new Token({ ...options, secret: importKey(key) });
  } else {
    const [api, { hmac }] = await legacy(name);
    token = new api[mode](hmac, { ...options, secret: api.importKey(key) });
  }
  const code = await token.generateCode();
  return code + " " + (await token.checkCode(code));
}
