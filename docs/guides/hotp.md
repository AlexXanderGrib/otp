# Generate and verify HOTP codes

[HOTP](../api/otp-io/classes/HOTP.md) uses a shared counter in place of a clock. A token and its verifier must agree on the key, counter, digit count and algorithm.

## Generate at a counter

The [hotp](../api/otp-io/functions/hotp.md) function takes a non-negative safe integer. With the RFC 4226 test secret and counter zero, the six-digit result is always the same.

```ts
import { hotp, importKey } from "otp-io";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
console.log(await hotp({ secret, counter: 0 })); // 755224
```

## Check and advance

Neither generation nor verification changes the counter. On a successful match, [increment](../api/otp-io/classes/HOTP.md#increment) advances the instance and returns the new value.

```ts
import { HOTP, importKey } from "otp-io";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new HOTP({ secret, counter: 0 });
if (await token.checkCode("755224")) token.increment();
console.log(token.options.counter); // 1
console.log(await token.generateCode()); // 287082
```

## Persist the next counter

Keep the next expected counter per enrollment. After checking, update it in storage only if it still equals the value you checked. Grant access only if that write succeeds. This prevents two simultaneous requests from consuming the same counter.

HOTP checks up to 10 counters ahead. After a match, atomically advance the stored counter to `match.counter + 1` before granting access.

```ts
import { HOTP, importKey } from "otp-io";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const token = new HOTP({ secret, counter: 1, window: 2 });
const match = await token.verify("969429");
console.log(match?.counter, match?.delta); // 3 2
```
