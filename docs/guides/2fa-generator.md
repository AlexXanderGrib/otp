# 2FA code generator

Generate live 2FA codes from a Base32 key or `otpauth://` link. Check up to 50 TOTP codes with individual countdowns in your browser.

## How to get a 2FA code

1. Try the public example first. Watch the countdown reach zero and the one-time password (OTP) change. Two-factor authentication (2FA) pairs a second factor like this code with your password.
2. For your own test accounts, paste one setup key per line. Spaces in Base32 keys are fine. A TOTP enrollment link carries its own algorithm, digit count and period.
3. Copy the code for the matching line. **Copy all** keeps the original order and copies only codes. Clear the tool when you finish.

Use the key issued by the service you are testing. A newly generated random key cannot recover access to an existing account. For everyday sign-ins, keep your real keys in a trusted authenticator.

## Compare a key and a TOTP link

Keep the public example on line 1. On line 2, paste the sample setup link from the [QR code generator](otpauth-qr-code.md#what-does-the-link-contain). Select **Get codes**. Both should match. Edit the keys and set eight digits. Run again and only the first code expands.

**Copy all** stays disabled if any row is invalid. Remove blank lines and fix the flagged keys before copying.

The page uses Web Crypto on your device. It does not put keys in requests, page URLs or browser storage. Clipboard history and browser extensions can still expose copied data. Never send a setup key to someone asking for a login code.

## Why is my OTP different?

- **Wrong key format.** Enter the Base32 setup key, not a password, recovery code or previous OTP. Base32 uses letters A–Z and digits 2–7.
- **Clock drift.** Enable automatic time on both devices. A code copied just before rollover may already have expired when it reaches the server.
- **Different settings.** Check the algorithm, digits and period. A bare key uses SHA-1, six digits and 30 seconds. HOTP uses a [counter](hotp.md) and has no expiry timer.

## Generate TOTP in TypeScript

Install [otp-io](index.md). This is the calculation behind the live display. It reads the clock once so the code and countdown refer to the same time step.

```ts
import { importKey, parseKeyUri, totp } from "otp-io";
import { hmac } from "otp-io/crypto-web";

async function currentCode(input: string, now = new Date()) {
  const value = input.trim();
  const options = /^otpauth:\/\//i.test(value)
    ? parseKeyUri(value)
    : {
        type: "totp" as const,
        stepSeconds: 30,
        secret: importKey(value.replace(/\s/g, ""))
      };
  if (options.type !== "totp") throw new Error("Expected TOTP");
  const period = options.stepSeconds ?? 30;
  const remaining = period - (Math.floor(now.getTime() / 1000) % period);
  const code = await totp(hmac, { ...options, now });
  return { code, remaining };
}

const key = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const result = await currentCode(key, new Date(59000));
console.log(result.code, result.remaining); // 287082 1
```

Omit the fixed date for live use. Update the countdown from the device clock and calculate a new code when the step changes. Keep the result as a string to preserve leading zeros.

Setting up a test account? Create its enrollment link with the [2FA QR code generator](otpauth-qr-code.md). For a sign-in flow, [verify TOTP on the server](totp.md#verify-on-the-server).

See how to [require TOTP after sign-in with Passport.js and Express](passport-totp.md).
