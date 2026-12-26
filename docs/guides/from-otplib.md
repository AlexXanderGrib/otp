# otplib vs otp-io

Migrating from **otplib 13.6.0** to **otp-io 1.3.0** starts with two changes. Decode the Base32 key once and use the boolean returned by `checkCode`.

## Which one fits?

Both packages generate TOTP and HOTP codes, work in Node.js and browsers, and build enrollment URIs. The differences below apply to the full [otplib 13.6.0](https://www.npmjs.com/package/otplib/v/13.6.0) package. Version 12 used a different API.

| Feature | otplib | otp-io |
| --- | --- | --- |
| Direct runtime dependencies | 6 packages, including plugins | None |
| Crypto | Default plugin or a custom plugin | Pass [Node.js or Web Crypto](runtimes.md) explicitly or use the conditional export |
| Code generation | Async and sync with compatible plugins | Async |
| Verification | Result object with `valid` and match details on success | Promise resolving to a boolean |
| TOTP tolerance | Seconds, optionally asymmetric | Symmetric steps from 0 to 10 |
| HOTP resynchronization | `counterTolerance` | Exact counter only |

Keep otplib if you need synchronous generation, a plugin stack or a matched time step for replay protection. Choose otp-io if you want built-in platform crypto, zero runtime dependencies and a small API for codes and [URI parsing](uris.md). Dependency counts alone say little about bundle size or security.

## Compare a fixed TOTP

Keep otplib installed during the transition. Run `npm install otp-io` and compare the same public RFC key at 59 seconds after the Unix epoch. The examples use six digits, SHA-1 and 30-second steps.

### Before with otplib

```js
import { generate, verify } from "otplib";

const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const options = { secret, epoch: 59, period: 30, digits: 6 };
const token = await generate(options);
const result = await verify({ ...options, token });
console.log(token, result.valid); // 287082 true
```

### After with otp-io

```ts
import { TOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new TOTP(hmac, { secret, stepSeconds: 30, digits: 6 });
const now = new Date(59 * 1000);
const code = await token.generateCode({ now });
const valid = await token.checkCode(code, { now });
console.log(code, valid); // 287082 true
```

`epoch` uses seconds. The JavaScript `Date` constructor takes milliseconds. Omit the override in production and pass the user's code to [checkCode](../api/otp-io/classes/TOTP.md#checkcode). Remove reads of `.valid` after awaiting it. If you use a custom `t0`, review that deployment separately. otp-io counts from the Unix epoch.

## Port keys and enrollment

1. Preserve the original key bytes. For Base32 strings use [importKey](../api/otp-io/functions/importKey.md). For raw bytes use [new SecretKey(bytes)](../api/otp-io/classes/SecretKey.md). Generate fresh keys only for new enrollments.
2. Map `period` to `stepSeconds`, retain `digits` and use the enrolled algorithm (`sha1`, `sha256` or `sha512`). Check any custom guardrails in your previous setup and retain those restrictions in your application.
3. Replace `generateURI({ issuer, label, secret })` with [getKeyUri](../api/otp-io/functions/getKeyUri.md). Pass the decoded key, `type: "totp"`, and `name: label` along with the issuer and enrolled settings. An existing device can continue using the same key and settings.

## Preserve acceptance rules

A zero `epochTolerance` maps to `window: 0`. For a 30-second period, `window: 1` accepts a complete step on either side. A five-second grace period or a past-only tolerance has no exact mapping. Test both sides of a rollover before changing policy.

If you pass `afterTimeStep` or store a matched step, keep that protection in place. A boolean cannot tell you which step matched. Decide how to preserve replay protection before switching, especially with a nonzero [window](totp.md#allow-for-clock-drift).

## Move HOTP counters

Replace `strategy: "hotp"` and the supplied counter with [HOTP](hotp.md). This example verifies the RFC 4226 token at counter zero.

```ts
import { HOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new HOTP(hmac, { secret, counter: 0 });
console.log(await token.checkCode("755224")); // true
```

Persist the next counter atomically after a successful check. If you use look-ahead, design and test a resynchronization path first. Before removing otplib, compare known successes, mismatches, rollovers, repeated submissions and leading zeros. Keep a single authoritative verifier during rollout.

Also migrating a service that uses `otpauth`? See [OTPAuth vs otp-io](from-otpauth.md).
