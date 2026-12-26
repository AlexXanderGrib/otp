import { TOTP, HOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto-web";

export async function run(mode) {
  const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  const token =
    mode === "TOTP"
      ? new TOTP(hmac, { secret, digits: 8, now: new Date(59000) })
      : new HOTP(hmac, { secret, counter: 0 });
  const code = await token.generateCode();
  return code + " " + (await token.checkCode(code));
}
