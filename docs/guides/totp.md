# Generate and verify TOTP codes

A [TOTP](../api/otp-io/classes/TOTP.md) code is tied to a time step. The defaults match common authenticator settings of SHA-1, six digits and a 30-second period.

## Generate a code

Use [totp](../api/otp-io/functions/totp.md) for a single calculation. This public test key gives the same result at every instant from second 30 through second 59 after the Unix epoch.

```ts
import { importKey, totp } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const now = new Date(59000);
console.log(await totp(hmac, { secret, now })); // 287082
```

## Verify on the server

Load the enrolled key and settings for the authenticated account. Accept only the code from the client. Leave `now` out to use the server clock on every call. Keep codes as strings so leading zeros survive.

```ts
import { TOTP, type SecretKey } from "otp-io";
import { hmac } from "otp-io/crypto-node";

export async function verify(secret: SecretKey, input: string) {
  if (!/^[0-9]{6}$/.test(input)) return false;
  const token = new TOTP(hmac, { secret });
  return token.checkCode(input);
}
```

[checkCode](../api/otp-io/classes/TOTP.md#checkcode) returns a promise. A mismatch resolves to `false`. Invalid configuration can reject the promise. Fail closed, rate-limit attempts per account and atomically record successful uses to prevent replay during the acceptance window.

## Allow for clock drift

The default `window: 0` checks only the current step. With `window: 1`, the previous and next steps also count. Here the user starts typing one second before a rollover and finishes just after it.

```ts
import { TOTP, importKey } from "otp-io";
import { hmac } from "otp-io/crypto";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new TOTP(hmac, { secret });
const now = new Date(60000);
console.log(await token.checkCode("287082", { now })); // false
console.log(await token.checkCode("287082", { now, window: 1 })); // true
```

A [window](../api/otp-io/type-aliases/TOTPOptions.md#window) counts steps in each direction, from 0 to 10. Each step lasts `stepSeconds` seconds. Larger windows accept more codes and require up to `2 * window + 1` HMAC operations. Use the smallest tolerance your users need. Overrides affect just that call.

Try the [live 2FA code generator](2fa-generator.md) to see exactly when a TOTP expires.
