# otp-io · TOTP and HOTP for TypeScript

<img src="./favicon.svg" align="right" alt="" width="80" height="80">

**otp-io** generates and verifies one-time passwords in Node.js and browsers with zero runtime dependencies. It supports Google Authenticator, builds `otpauth://` enrollment URIs, and includes TypeScript declarations for ESM and CommonJS.

[![Tests](https://github.com/AlexXanderGrib/otp/actions/workflows/test.yml/badge.svg)](https://github.com/AlexXanderGrib/otp/actions/workflows/test.yml)
[![npm](https://img.shields.io/npm/v/otp-io.svg)](https://www.npmjs.com/package/otp-io)
[![MIT](https://img.shields.io/npm/l/otp-io.svg)](./LICENSE.txt)

```sh
npm install otp-io@~1.2.8
```

[Homepage](https://otp.xxhax.com/) · [API reference](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/docs/api/README.md) · [Node.js and browser adapters](#nodejs-and-browser-adapters) · [Changelog](./CHANGELOG.md)

| Task | API |
| --- | --- |
| Verify a time-based code from an authenticator app | [TOTP](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/docs/api/otp-io/classes/TOTP.md) |
| Work with a counter-based token | [HOTP](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/docs/api/otp-io/classes/HOTP.md) |
| Build an enrollment URI for a QR renderer | [getKeyUri](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/docs/api/otp-io/functions/getKeyUri.md) |

This maintenance release keeps the 1.2.x defaults. `generateKey(randomBytes)` generates 10 bytes. For new enrollments, specify a size explicitly as shown below.

## Verify a TOTP code in TypeScript

This example uses the public [RFC 6238 test vectors](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/src/__tests__/totp.test.ts) with a fixed time and an eight-digit code. It runs without network access.

```typescript
import { TOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new TOTP(hmac, { secret, digits: 8 });
const accepted = await token.checkCode("94287082", { now: new Date(59000) });
console.log(accepted); // true
```

For sign-in, verify on the server using the enrolled account's secret and the current time. Keep codes as strings to preserve leading zeros. Your application handles secret storage, rate limiting and replay protection.

## Node.js and browser adapters

`otp-io/crypto` selects the adapter through package exports. Use [`otp-io/crypto-node`](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/docs/api/crypto-node/README.md) for Node.js or [`otp-io/crypto-web`](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/docs/api/crypto-web/README.md) for Web Crypto if your bundler needs an explicit import. Web Crypto requires a secure context, such as HTTPS or localhost.

The test suite includes [RFC 4226 counters](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/src/__tests__/hotp.test.ts) and [Google Authenticator examples](https://github.com/AlexXanderGrib/otp/blob/v1.2.8/src/__tests__/google-authenticator.test.ts). [CI](https://github.com/AlexXanderGrib/otp/actions/workflows/test.yml) also checks an installed npm tarball in Node.js and bundles a browser entry.

## Create a Google Authenticator enrollment URI

Generate a unique secret for each enrollment. Pass the URI to your QR renderer and confirm the first code before enabling two-factor authentication. The URI contains the secret. Keep both out of logs and analytics.

```typescript
import { generateKey, getKeyUri } from "otp-io";
import { randomBytes } from "otp-io/crypto";

const secret = generateKey(randomBytes, 20);
const url = getKeyUri({
  type: "totp",
  secret,
  name: "alice@example.org",
  issuer: "Example"
});
```
