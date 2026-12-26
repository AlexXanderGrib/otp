# Node.js and Web Crypto

The core library takes an HMAC function for codes and a random byte generator for new keys. The `otp-io/crypto` export selects an adapter through package export conditions.

Web Crypto is now the default. Explicit [adapters](#custom-adapters) still work.

Use Node.js `^20.19.0 || >=22.12.0` or an ES2022 browser with Web Crypto. Version 2 ships ES modules. Supported Node.js versions also accept `require()`.

## Node.js

Use [crypto-node](../api/crypto-node/README.md) to explicitly choose Node's built-in crypto implementation. This ES module uses a public test vector.

```ts
import { importKey, totp } from "otp-io";
import { hmac } from "otp-io/crypto-node";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const now = new Date(59000);
console.log(await totp(hmac, { secret, now })); // 287082
```

CommonJS consumers can use `const { TOTP } = require("otp-io")` and `const { hmac } = require("otp-io/crypto-node")`. Put asynchronous calls inside an async function.

## Browser

Use [crypto-web](../api/crypto-web/README.md) with a bundler targeting browsers. Web Crypto needs a secure context such as HTTPS or localhost. The older `otp-io/crypto-browser` path resolves to the same adapter.

```ts
import { importKey, totp } from "otp-io";
import { hmac } from "otp-io/crypto-web";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const now = new Date(59000);
console.log(await totp(hmac, { secret, now })); // 287082
```

Use browser generation for a local authenticator or a demo. A sign-in form should send the entered code over HTTPS to the server for verification. Keep the verifier's stored secrets off the client.

## Custom adapters

An [Hmac](../api/otp-io/type-aliases/Hmac.md) implementation takes the algorithm, key and message and returns a promise for the raw digest bytes. [RandomBytes](../api/otp-io/type-aliases/RandomBytes.md) must synchronously return exactly the requested number of cryptographically random bytes.
