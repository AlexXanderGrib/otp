# OTPAuth vs otp-io

When migrating from **OTPAuth 9.6.0** to **otp-io 1.3.0**, check the verification window first. A code from the previous time step can change from accepted to rejected.

## Which one fits?

Both libraries support TOTP, HOTP and enrollment URIs in Node.js and browsers. This comparison covers the [otpauth 9.6.0](https://www.npmjs.com/package/otpauth/v/9.6.0) npm package. The `otpauth://` URI scheme works independently of either library.

| Feature | OTPAuth | otp-io |
| --- | --- | --- |
| Direct runtime dependencies | One, `@noble/hashes` | None |
| Code generation | Synchronous | Async with a [crypto adapter](runtimes.md) |
| Verification | Numeric offset or `null` | Promise resolving to a boolean |
| Default TOTP window | One step on each side | Current step only |
| HOTP generation | Advances the instance counter when omitted | Counter changes only on explicit update |
| URI import | `URI.parse` returns an instance | [parseKeyUri](uris.md#parse-a-uri) returns options |

Keep OTPAuth if you need synchronous results, the matched offset or algorithms outside SHA-1, SHA-256 and SHA-512. Choose otp-io if you prefer explicit counter management, platform crypto and zero runtime dependencies.

## Compare the same rollover

Install `otp-io` alongside `otpauth` with `npm install otp-io`. These examples use the same public test key. A code generated at second 59 is checked again at second 60.

### Before with OTPAuth

```js
import { TOTP } from "otpauth";

const token = new TOTP({
  secret: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
  period: 30, digits: 6, algorithm: "SHA1"
});
const code = token.generate({ timestamp: 59000 });
const delta = token.validate({ token: code, timestamp: 60000 });
console.log(code, delta, delta !== null); // 287082 -1 true
```

An offset of `0` means a current-step match, so `Boolean(delta)` would reject a correct code. Only `null` means no match.

### After with otp-io

```ts
import { TOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new TOTP(hmac, {
  secret, stepSeconds: 30, digits: 6, algorithm: "sha1"
});
const code = await token.generateCode({ now: new Date(59000) });
const now = new Date(60000);
console.log(await token.checkCode(code, { now })); // false
console.log(await token.checkCode(code, { now, window: 1 })); // true
```

Set `window: 1` on the instance if both adjacent steps should remain valid. If your previous verifier used zero, keep zero. Replace the old null check with the awaited boolean itself. A comparison like `false !== null` would accept invalid codes. Handle [rejected promises](troubleshooting.md#verification-throws) as failures.

## Transfer existing accounts

- Pass `oldToken.secret.base32` to [importKey](../api/otp-io/functions/importKey.md). Preserve the key across the migration. A freshly generated key would require the user to pair again.
- Convert `timestamp` in milliseconds with `new Date(timestamp)`. Omit fixed times for live verification. Map `period` to `stepSeconds` and retain the digit count.
- Map `SHA1`, `SHA256` and `SHA512` to their lowercase identifiers. Inventory other algorithms or custom HMAC implementations separately. Changing an algorithm unilaterally breaks existing codes.
- For an existing enrollment URI, replace `URI.parse(uri)` with [parseKeyUri](../api/otp-io/functions/parseKeyUri.md). Inspect `options.type` and pass the options to the appropriate constructor. The account label is called `name`.

## Move HOTP state

OTPAuth's instance method `generate()` advances its internal counter when you omit the counter argument. In otp-io, generation and verification leave it unchanged. For a **generator**, advance it explicitly after producing a code.

```ts
import { HOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new HOTP(hmac, { secret, counter: 0 });
const code = await token.generateCode();
const next = token.increment();
console.log(code, next); // 755224 1
```

For a **verifier**, load the next expected counter and [persist its advance](hotp.md#persist-the-next-counter) only on success. OTPAuth's HOTP window and `afterCounter` have no direct equivalent. Preserve replay checks and resynchronization in the application before retiring the previous verifier.

## Verify the cutover

Compare both implementations with test accounts, including an expired code, a leading zero and a repeated counter. Check that callers await every result and no longer use offset arithmetic. Keep production keys and codes out of test logs. Remove `otpauth` once all callers use the new API.

For the similarly named `otplib` package, follow [otplib vs otp-io](from-otplib.md).
