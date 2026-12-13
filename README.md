# OTP io

> Typed HOTP and TOTP for Node.js and the web

<img src="./favicon.svg" align="right" alt="OTP io logo" width="96" height="96">

[![Test Status](https://github.com/AlexXanderGrib/otp/actions/workflows/test.yml/badge.svg)](https://github.com/AlexXanderGrib/otp)
[![Downloads](https://img.shields.io/npm/dt/otp-io.svg)](https://npmjs.com/package/otp-io)
[![last commit](https://img.shields.io/github/last-commit/AlexXanderGrib/otp.svg)](https://github.com/AlexXanderGrib/otp)
[![codecov](https://img.shields.io/codecov/c/github/AlexXanderGrib/otp/main.svg)](https://codecov.io/gh/AlexXanderGrib/otp)
[![GitHub](https://img.shields.io/github/stars/AlexXanderGrib/otp.svg)](https://github.com/AlexXanderGrib/otp)
[![otp-io](https://snyk.io/advisor/npm-package/otp-io/badge.svg)](https://snyk.io/advisor/npm-package/otp-io)
[![Known Vulnerabilities](https://snyk.io/test/npm/otp-io/badge.svg)](https://snyk.io/test/npm/otp-io)
[![Quality](https://img.shields.io/npms-io/quality-score/otp-io.svg?label=quality%20%28npms.io%29&)](https://npms.io/search?q=otp-io)
[![npm](https://img.shields.io/npm/v/otp-io.svg)](https://npmjs.com/package/otp-io)
[![license MIT](https://img.shields.io/npm/l/otp-io.svg)](https://github.com/AlexXanderGrib/otp/blob/main/LICENSE.txt)
[![Size](https://img.shields.io/bundlephobia/minzip/otp-io)](https://bundlephobia.com/package/otp-io)

[Example](#how-it-works) &bull; [API reference](./docs/api/README.md) &bull; [Changelog](./CHANGELOG.md)

## Why use this lib?

- **Small.** Tree-shakable, 0 dependencies
- **Tested.** Compatibility with [Google Authenticator](https://github.com/google/google-authenticator/wiki/Key-Uri-Format) and with [RFC4226 (HOTP)](https://www.ietf.org/rfc/rfc4226.txt) and [RFC6238 (TOTP)](https://www.ietf.org/rfc/rfc6238.txt)

## Install

- `npm`
  ```bash
  npm i otp-io
  ```
- `Yarn`
  ```bash
  yarn add otp-io
  ```

## What is this?

- HOTP uses a shared secret and an incrementing counter to generate a numeric code.
- TOTP uses the number of complete time steps since the Unix epoch as its HOTP counter.
- The defaults for authenticator apps are SHA-1, six digits and a 30-second time step.

## How it works?

```typescript
// 1. Import library - use totp (code changes with time)
import { totp, generateKey, getKeyUri } from "otp-io";
// 2. Import crypto adapter. 
// Specify `crypto-node` or `crypto-web` if node/bundler cannot 
// detect correct version
import { hmac, randomBytes } from "otp-io/crypto";

// 3. Generate a 20-byte secret
const secret = generateKey(randomBytes);

// 4. Get key import url
const url = getKeyUri({
  type: "totp",
  secret,
  name: "User's Username",
  issuer: "Your Site Name"
});

// 5. Show it to user as QR code - send it back to client
// Get 6-digit code back from him, as confirmation of saving secret key

const input = "...";

const code = await totp(hmac, { secret });

if (code === input) {
  // 6. Done. User configured your key
}
```

## Import an enrollment URI

`parseKeyUri` accepts a string or a `URL`. It returns the account name, issuer, decoded secret and algorithm settings. HOTP includes the starting counter. TOTP includes the period in seconds.

Avoid colons in account names and issuers. Authenticator apps use a colon to separate these fields. `getKeyUri` and `parseKeyUri` preserve embedded colons on a round trip and call `console.warn` without logging account details. For a name like `team:alice` with no issuer, `getKeyUri` adds an empty `issuer=` parameter to distinguish the name from an issuer prefix.

```typescript
import { HOTP, TOTP, parseKeyUri } from "otp-io";
import { hmac } from "otp-io/crypto";

const options = parseKeyUri(url);
const token = options.type === "hotp"
  ? new HOTP(hmac, options)
  : new TOTP(hmac, options);
```

## Allow for clock drift

`window` counts **code steps in each direction**. Each step lasts `stepSeconds` seconds (30 by default). The library defaults to `window: 0`, so `TOTP.checkCode` accepts only the current step.

For codes entered by hand, start with `window: 1`. This accepts the previous step if the code rolls over while someone types, and the next step if their device clock runs ahead. Set it on the instance or override it for one check.

Use an integer from 0 to 10. Larger windows accept more codes and take more work to check. The maximum of 10 allows up to 21 HMAC calculations per check.

```typescript
const token = new TOTP(hmac, { secret, window: 1 });
const accepted = await token.checkCode(input);
const currentStepOnly = await token.checkCode(input, { window: 0 });
```

## Choose a key length

Use `HmacKeyLength[algorithm]` to generate a secret with the recommended size in bytes. SHA-1 uses 20 bytes, SHA-256 uses 32, and SHA-512 uses 64.

```typescript
import { HmacAlgorithm, HmacKeyLength, generateKey } from "otp-io";
import { randomBytes } from "otp-io/crypto";

const algorithm = HmacAlgorithm.SHA256;
const secret = generateKey(randomBytes, HmacKeyLength[algorithm]);
```

## Upgrading from 1.2.x to 1.3.0

- **Imports** — Use named imports such as `import { TOTP } from "otp-io"`. The TypeScript declarations now match the ESM entry point, which has no default export.
- **New secrets** — `generateKey(randomBytes)` now generates 20 bytes by default. Allow 32 characters for the exported Base32 string, up from 16. To keep the previous size, call `generateKey(randomBytes, 10)`. Existing 10-byte secrets still work.
- **Validation** — `importKey` rejects empty or malformed Base32. Padded and unpadded strings are supported. Use a non-negative safe integer for the HOTP counter, a positive whole number of seconds for the TOTP period, and an integer from 1 to 10 for `digits`. Invalid options can cause `checkCode()` to reject its promise. A mismatched code still resolves to `false`.
- **Code formatting** — Keep codes as strings to preserve leading zeros. HOTP and TOTP now always return the requested number of digits.
- **Enrollment** — `pad` is deprecated. Generate a properly sized key for new enrollments. Keep `pad: true` for existing accounts that rely on key repetition. Their enrollment URIs now include the same effective key used for code generation.

## API reference

[Browse the Markdown API reference](./docs/api/README.md)
