# Migrate from otp-io 1.2.x

Before upgrading to 1.3.0, test your stored enrollment settings with synthetic accounts. Existing 10-byte keys still work.

## Update imports

Use named imports. The ESM entry point has no default export and the declarations now reflect that. Choose the [adapter](runtimes.md) that matches your runtime.

## Size new keys

[generateKey](../api/otp-io/functions/generateKey.md) now defaults to 20 bytes. Allow 32 unpadded Base32 characters instead of 16 for that default. Larger algorithms may require additional storage.

```ts
import { generateKey, HmacAlgorithm, HmacKeyLength } from "otp-io";
import { randomBytes } from "otp-io/crypto";

const algorithm = HmacAlgorithm.SHA256;
const secret = generateKey(randomBytes, HmacKeyLength[algorithm]);
console.log(secret.bytes.length); // 32
```

Keep the deprecated `pad: true` only for existing TOTP enrollments that rely on key repetition. Their enrollment URIs now carry the same effective key used for code generation.

## Validate stored options

- Use a non-empty valid Base32 secret. Both padded and unpadded input work.
- Check that HOTP counters are non-negative safe integers and TOTP periods are positive safe integers in seconds.
- Use an integer from 1 to 10 for `digits`. Codes are fixed-width strings, including leading zeros.
- Handle rejected promises separately from mismatches. See [troubleshooting](troubleshooting.md#verification-throws).

## Adopt new APIs

[parseKeyUri](uris.md#parse-a-uri) reads enrollment settings. [TOTP.checkCode](totp.md#allow-for-clock-drift) accepts a window from 0 to 10 steps on each side. The default remains the current step only.
