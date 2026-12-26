# TOTP and HOTP in TypeScript

Generate and verify one-time passwords in Node.js and browsers. **otp-io** has zero runtime dependencies and works with Google Authenticator.

## Install

```sh
npm install otp-io
```

## Try it out

```ts
import { TOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new TOTP(hmac, { secret, digits: 8 });
const now = new Date(59000);
const code = await token.generateCode({ now });
const valid = await token.checkCode(code, { now });
console.log(code, valid); // 94287082 true
```

```ts
import { HOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new HOTP(hmac, { secret, counter: 0 });
const code = await token.generateCode();
const valid = await token.checkCode(code);
console.log(code, valid); // 755224 true
```

These examples use public test data from [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238#appendix-B) and [RFC 4226](https://www.rfc-editor.org/rfc/rfc4226#appendix-D). The fixed time and counter make each result reproducible. Run the snippets in an ES module with top-level `await`.

## Choose TOTP or HOTP

- **[TOTP](totp.md)** changes with the clock. Choose it for sign-in with an authenticator app. Both sides need the same time step and reasonably synchronized clocks.
- **[HOTP](hotp.md)** changes with a counter. Choose it for an event-based token. Your server must remember which counter to accept next.

## Before you ship

Create a unique key for each enrollment and [pair the authenticator](google-authenticator.md). Keep the server copy encrypted and verify sign-ins on the server. Limit attempts and prevent reuse of accepted codes. Never use the public test key in a real account.

See [Node.js and Web Crypto](runtimes.md) for adapter selection or browse the [API reference](../api/README.md).

## Switching libraries

Compare [otplib and otp-io](from-otplib.md) or [OTPAuth and otp-io](from-otpauth.md). Each guide runs a fixed example through both APIs and explains how to preserve existing enrollments.

## 2FA tools

Try two-factor authentication in the browser with public test data. Use the [2FA code generator](2fa-generator.md) to see a time-based OTP refresh, or build an enrollment link in the [2FA QR code generator](otpauth-qr-code.md).
