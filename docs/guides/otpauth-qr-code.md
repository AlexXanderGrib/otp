# 2FA QR code generator

Turn a Base32 key into a QR code for Google Authenticator. Create a TOTP or HOTP `otpauth://` link and download the SVG in your browser.

## How to create a 2FA QR code

1. Enter the service name as the issuer and a recognizable account label. The authenticator shows these names so you can find the right one-time password.
2. Enter the Base32 secret from your test service or generate a new random key for a new enrollment. Both the verifier and the authenticator need the same key.
3. Scan the QR code in your authenticator, or copy the link into an app that supports importing it. Confirm the first OTP with the service before enabling two-factor authentication.

**Protect the QR code like the key itself.** Anyone who scans it can generate the same codes. The SVG and setup link contain the secret. Keep them out of public issue reports, logs and shared folders.

Scan the public example as a test entry. Find `alice` under `Example` and compare its six digits with the [live TOTP example](2fa-generator.md) during the same 30-second interval. Delete the test entry afterwards.

## Choose compatible settings

For [Google Authenticator](google-authenticator.md), start with TOTP, SHA-1, six digits and a 30-second period. Some apps ignore custom settings. Changing a value here does not change an account already enrolled on another device.

For [HOTP](hotp.md), enter the next expected counter instead of a period. After accepting a code, the verifier must persist the next counter. Scanning a second copy of an HOTP setup can put devices out of sync.

## What does the link contain?

In `otpauth://totp/Example:alice`, the host selects TOTP and the label identifies the service and account. The query carries the Base32 secret and settings. The QR code encodes this exact link. The following example uses a public test key.

```text
otpauth://totp/Example:alice?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Example&period=30&algorithm=SHA1&digits=6
```

## Why does the app reject the QR code?

Check that the app supports the selected OTP type. Avoid colons inside the issuer or account name and keep the entire white border visible. If scanning works but the codes differ, [inspect the URI settings](uris.md#parse-a-uri) or compare the public example in the [2FA code generator](2fa-generator.md).

On one phone? If your app supports [manual setup](google-authenticator.md#pair-the-device), enter the Base32 key and choose time-based mode for TOTP. Generating a new key here cannot restore a lost account.

## Generate a QR code in TypeScript

```sh
npm install otp-io @vkontakte/vk-qr
```

Use [getKeyUri](../api/otp-io/functions/getKeyUri.md) to encode the label and options, then pass the complete URI to [@vkontakte/vk-qr](https://github.com/VKCOM/vk-qr). Leave a white margin around the QR pattern so scanners can find its edges.

```ts
import { getKeyUri, importKey, parseKeyUri } from "otp-io";
import { createQR } from "@vkontakte/vk-qr";

const uri = getKeyUri({
  type: "totp",
  issuer: "Example",
  name: "alice",
  secret: importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"),
  stepSeconds: 30,
  digits: 6,
  algorithm: "sha1"
});
const svg = createQR(uri, {
  qrSize: 512,
  ecc: 1,
  isShowBackground: true,
  backgroundPadding: 52,
  backgroundRadius: 0
});
console.log(parseKeyUri(uri).name, svg.includes("<svg")); // alice true
```

For a fresh enrollment, replace the public key with a random one. The browser adapter uses Web Crypto. Generate the key once and keep it stable while editing the label.

```ts
import { generateKey, HmacKeyLength } from "otp-io";
import { randomBytes } from "otp-io/crypto-web";

const secret = generateKey(randomBytes, HmacKeyLength.sha1);
console.log(secret.bytes.length); // 20
```

See how to [require TOTP after sign-in with Passport.js and Express](passport-totp.md).
