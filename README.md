# otp-io · TOTP and HOTP for TypeScript

<img src="./favicon.svg" align="right" alt="" width="80" height="80">

**otp-io** generates and verifies one-time passwords in Node.js and browsers with zero runtime dependencies. It supports Google Authenticator, parses and builds `otpauth://` enrollment URIs, and includes TypeScript declarations.

[![Tests](https://github.com/AlexXanderGrib/otp/actions/workflows/test.yml/badge.svg)](https://github.com/AlexXanderGrib/otp/actions/workflows/test.yml)
[![npm](https://img.shields.io/npm/v/otp-io.svg)](https://www.npmjs.com/package/otp-io)
[![MIT](https://img.shields.io/npm/l/otp-io.svg)](./LICENSE.txt)

```sh
npm install otp-io
```

Requires Node.js `^20.19.0 || >=22.12.0` or a browser with ES2022 and Web Crypto support.

[Quick start](https://otp.xxhax.com/) · [API reference](https://otp.xxhax.com/api/) · [Node.js and browser adapters](#nodejs-and-browser-adapters) · [Migration guide](https://otp.xxhax.com/migration/) · [Upgrade to v2](#upgrading-to-v2) · [Changelog](./CHANGELOG.md)

| Task | API |
| --- | --- |
| Verify a time-based code from an authenticator app | [TOTP](https://github.com/AlexXanderGrib/otp/blob/main/docs/api/otp-io/classes/TOTP.md) |
| Work with a counter-based token | [HOTP](https://github.com/AlexXanderGrib/otp/blob/main/docs/api/otp-io/classes/HOTP.md) |
| Build an enrollment URI for a QR renderer | [getKeyUri](https://github.com/AlexXanderGrib/otp/blob/main/docs/api/otp-io/functions/getKeyUri.md) |
| Read an existing enrollment URI | [parseKeyUri](https://github.com/AlexXanderGrib/otp/blob/main/docs/api/otp-io/functions/parseKeyUri.md) |

## Verify a TOTP code in TypeScript

This example uses the public [RFC 6238 test vectors](https://github.com/AlexXanderGrib/otp/blob/main/src/__tests__/totp.test.ts) with a fixed time and an eight-digit code. It runs without network access.

```typescript
import { TOTP, importKey } from "otp-io";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new TOTP({ secret, digits: 8 });
const accepted = await token.checkCode("94287082", { now: new Date(59000) });
console.log(accepted); // true
```

For sign-in, verify on the server using the enrolled account's secret and the current time. Keep codes as strings to preserve leading zeros. Your application handles secret storage, rate limiting and replay protection.

## Node.js and browser adapters

`generateKey()`, `hotp(options)`, `totp(options)`, `new HOTP(options)` and `new TOTP(options)` use Web Crypto by default. You can still pass a custom adapter as the first argument.

```typescript
import { generateKey, totp } from "otp-io";
import { hmac, randomBytes } from "otp-io/crypto";

const secret = generateKey(randomBytes);
const code = await totp(hmac, { secret });
```

`otp-io/crypto` selects the adapter through package exports. Use [`otp-io/crypto-node`](https://github.com/AlexXanderGrib/otp/blob/main/docs/api/crypto-node/README.md) for Node.js or [`otp-io/crypto-web`](https://github.com/AlexXanderGrib/otp/blob/main/docs/api/crypto-web/README.md) for Web Crypto if your bundler needs an explicit import. Web Crypto requires a secure context, such as HTTPS or localhost.

The test suite includes [RFC 4226 counters](https://github.com/AlexXanderGrib/otp/blob/main/src/__tests__/hotp.test.ts) and [Google Authenticator examples](https://github.com/AlexXanderGrib/otp/blob/main/src/__tests__/google-authenticator.test.ts). [CI](https://github.com/AlexXanderGrib/otp/actions/workflows/test.yml) also checks an installed npm tarball in Node.js and bundles a browser entry.

## Create a Google Authenticator enrollment URI

Generate a unique secret for each enrollment. Pass the URI to your QR renderer and confirm the first code before enabling two-factor authentication. The URI contains the secret. Keep both out of logs and analytics.

```typescript
import { generateKey, getKeyUri } from "otp-io";

const secret = generateKey();
const url = getKeyUri({
  type: "totp",
  secret,
  name: "alice@example.org",
  issuer: "Example"
});
```

## Parse an otpauth:// URI

`parseKeyUri` accepts a string or a `URL`. It returns the account name, issuer, decoded secret and algorithm settings. HOTP includes the starting counter. TOTP includes the period in seconds.

Avoid colons in account names and issuers. Authenticator apps use a colon to separate these fields. `getKeyUri` and `parseKeyUri` preserve embedded colons on a round trip and call `console.warn` without logging account details. For a name like `team:alice` with no issuer, `getKeyUri` adds an empty `issuer=` parameter to distinguish the name from an issuer prefix.

```typescript
import { HOTP, TOTP, parseKeyUri } from "otp-io";

export function readEnrollment(url: string) {
  const options = parseKeyUri(url);
  return options.type === "hotp"
    ? new HOTP(options)
    : new TOTP(options);
}
```

## Allow for clock drift

`window` counts **code steps in each direction**. Each step lasts `stepSeconds` seconds (30 by default). The library defaults to `window: 0`, so `TOTP.checkCode` accepts only the current step.

For codes entered by hand, consider `window: 1`. This accepts the previous step if the code rolls over while someone types, and the next step if their device clock runs ahead. Set it on the instance or override it for one check.

Use an integer from 0 to 10. Larger windows accept more codes and take more work to check. The maximum of 10 allows up to 21 HMAC calculations per check.

```typescript
import { TOTP, type SecretKey } from "otp-io";

export function verifyWithTolerance(secret: SecretKey, input: string) {
  const token = new TOTP({ secret, window: 1 });
  return token.checkCode(input);
}
```

## Inspect a match and prevent replay

`verify(code, overrides?)` returns `null` on a mismatch or `{ counter, delta }` on success. `counter` is the absolute HOTP counter or TOTP time step. `delta` is its offset from the requested counter or current step. Use `checkCode()` for a boolean. Invalid settings and crypto errors reject the promise.

```typescript
import { HOTP, TOTP, importKey } from "otp-io";

// Public RFC test key and fixed time for this example only.
const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const time = new TOTP({ secret, window: 1 });
await time.verify("287082", { now: new Date(60_000) }); // { counter: 1, delta: -1 }

const event = new HOTP({ secret, counter: 1, window: 2 });
await event.verify("969429"); // { counter: 3, delta: 2 }
```

- **TOTP** checks the current step first, then the closest steps on either side, preferring the earlier step on ties. Atomically store the matched counter per credential only if it is newer than the last accepted counter. Grant access only if that update succeeds.
- **HOTP** checks the starting counter and up to `window` subsequent counters (0–10, default 0). It never checks past counters. Atomically advance the stored counter from the original value to `match.counter + 1` before accepting the code. Re-enroll if the counter reaches the safe integer limit.

Neither method changes instance or database state. Windows apply only to verification and are omitted from enrollment URIs. For correctly formatted input, verification checks every digit of every valid candidate in the window. All runtimes use the same JavaScript comparison without an early exit. JavaScript engines cannot guarantee constant execution time.

## Read the TOTP clock

Use the same `now` for a consistent snapshot. With a 30-second period, 45 seconds after the Unix epoch is halfway through the second step.

```typescript
import { TOTP, generateKey } from "otp-io";

const token = new TOTP({ secret: generateKey() });
const at = { now: new Date(45_000) };
token.counter(at);   // 1
token.remaining(at); // 15 seconds, including fractions between whole seconds
token.progress(at);  // 0.5 (elapsed fraction from 0 up to, but excluding, 1)
```

At a step boundary, progress resets to zero and the full period remains.

## Choose a key length

Use `HmacKeyLength[algorithm]` to generate a secret with the recommended size in bytes. SHA-1 uses 20 bytes, SHA-256 uses 32, and SHA-512 uses 64.

```typescript
import { HmacAlgorithm, HmacKeyLength, generateKey } from "otp-io";

const algorithm = HmacAlgorithm.SHA256;
const secret = generateKey(HmacKeyLength[algorithm]);
```

## Upgrading to v2

Version 2 ships one ES module build. Existing adapter imports still work. Accounts using the deprecated `pad: true` option need a one-time key conversion. Use a bundler that supports package exports. In TypeScript, use `moduleResolution: "bundler"` for bundled apps or `module: "NodeNext"` for Node.js.

CommonJS applications on supported Node.js versions can load the same modules synchronously. Node.js 22.12.0 may print an experimental warning when loading ESM with `require()`.

```js
const { TOTP, importKey } = require("otp-io");
const { hmac } = require("otp-io/crypto");
```

If your runtime cannot load ESM, stay on `otp-io@1` until you upgrade.

### Migrate repeated TOTP keys

Remove the `pad` option. If it was absent or false, keep the secret unchanged. For accounts that used `pad: true`, convert the original key with the same algorithm used for verification. Store the result together with the removal of the flag. Version 2 rejects `pad: true` to avoid silently generating different codes.

```typescript
import { exportKey, importKey, migratePaddedKey, type HmacAlgorithm } from "otp-io";

export function convertLegacySecret(base32: string, algorithm: HmacAlgorithm) {
  return exportKey(migratePaddedKey(importKey(base32), algorithm));
}
```

The helper reproduces the old key repetition exactly and leaves sufficiently long keys unchanged. Repetition adds no entropy. Generate a fresh random secret for new enrollments.

### Additional changes since 1.2.x

- **Imports** — Use named imports such as `import { TOTP } from "otp-io"`. The TypeScript declarations now match the ESM entry point, which has no default export.
- **New secrets** — `generateKey(randomBytes)` now generates 20 bytes by default. Allow 32 characters for the exported Base32 string, up from 16. To keep the previous size, call `generateKey(randomBytes, 10)`. Existing 10-byte secrets still work.
- **Validation** — `importKey` rejects empty or malformed Base32. Padded and unpadded strings are supported. Use a non-negative safe integer for the HOTP counter, a positive whole number of seconds for the TOTP period, and an integer from 1 to 10 for `digits`. Invalid options can cause `checkCode()` to reject its promise. A mismatched code still resolves to `false`.
- **Code formatting** — Keep codes as strings to preserve leading zeros. HOTP and TOTP now always return the requested number of digits.

## API reference

[Browse the Markdown API reference](https://github.com/AlexXanderGrib/otp/blob/main/docs/api/README.md)

## Migrating from another library

- [otplib vs otp-io](https://otp.xxhax.com/from-otplib/) covers verification results, time units and counter tolerances.
- [OTPAuth vs otp-io](https://otp.xxhax.com/from-otpauth/) covers offset checks, default windows and HOTP counter updates.
