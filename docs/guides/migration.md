# otp-io 1.2 → 1.3 → 2.0

Upgrading directly from 1.2? Follow both sections. From 1.3, start at [2.0](#13--20). Test existing enrollments before switching.

## 1.2 → 1.3

```sh
npm install otp-io@1.3.0
```

### Update imports

Use named imports. The ESM entry point has no default export and the declarations now reflect that. Choose the [adapter](runtimes.md) that matches your runtime.

### Size new keys

[generateKey](../api/otp-io/functions/generateKey.md) now defaults to 20 bytes. Allow 32 unpadded Base32 characters instead of 16 for that default. Larger algorithms may require additional storage.

```ts
import { generateKey, HmacAlgorithm, HmacKeyLength } from "otp-io";
import { randomBytes } from "otp-io/crypto";

const algorithm = HmacAlgorithm.SHA256;
const secret = generateKey(randomBytes, HmacKeyLength[algorithm]);
console.log(secret.bytes.length); // 32
```

Keep the deprecated `pad: true` only for existing TOTP enrollments that rely on key repetition. Their enrollment URIs now carry the same effective key used for code generation.

### Validate stored options

- Use a non-empty valid Base32 secret. Both padded and unpadded input work.
- Check that HOTP counters are non-negative safe integers and TOTP periods are positive safe integers in seconds.
- Use an integer from 1 to 10 for `digits`. Codes are fixed-width strings, including leading zeros.
- Handle rejected promises separately from mismatches. See [troubleshooting](troubleshooting.md#verification-throws).

### Adopt new APIs

[parseKeyUri](uris.md#parse-a-uri) reads enrollment settings. [TOTP.checkCode](totp.md#allow-for-clock-drift) accepts a window from 0 to 10 steps on each side. The default remains the current step only.

## 1.3 → 2.0

```sh
npm install otp-io@2
```

Use Node.js `^20.19.0 || >=22.12.0` or an ES2022 browser with Web Crypto. Version 2 ships ES modules. Supported Node.js versions also accept `require()`.

### Web Crypto

Web Crypto is now the default. Explicit [adapters](runtimes.md) still work.

```ts
import { TOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const before = new TOTP(hmac, { secret });
const after = new TOTP({ secret });
const now = new Date(59000);
const code = await before.generateCode({ now });
console.log(code, await after.checkCode(code, { now })); // 287082 true
```

### `pad: true`

Only convert TOTP keys that used `pad: true`. Call [migratePaddedKey](../api/otp-io/functions/migratePaddedKey.md) once with the original algorithm. Save the converted key and remove `pad` together. Keep all other keys unchanged.

```ts
import { exportKey, importKey, migratePaddedKey, type HmacAlgorithm } from "otp-io";

export function migrate(base32: string, algorithm: HmacAlgorithm, pad: boolean) {
  if (!pad) return base32;
  return exportKey(migratePaddedKey(importKey(base32), algorithm));
}
```

### `checkCode()` / `verify()`

Keep `checkCode()` for a boolean. [verify()](../api/otp-io/classes/TOTP.md#verify) returns `{ counter, delta }` or `null`. Store the matched counter atomically to prevent replay.

```ts
import { HOTP, TOTP, importKey } from "otp-io";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const time = new TOTP({ secret, window: 1 });
const match = await time.verify("287082", { now: new Date(60000) });
console.log(match?.counter, match?.delta); // 1 -1

const event = new HOTP({ secret, counter: 1, window: 2 });
const eventMatch = await event.verify("969429");
console.log(eventMatch?.counter, eventMatch?.delta); // 3 2
```

HOTP checks up to 10 counters ahead. After a match, atomically advance the stored counter to `match.counter + 1` before granting access.
