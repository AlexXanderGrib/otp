# Build and parse otpauth:// URIs

The [Key URI format](https://github.com/google/google-authenticator/wiki/Key-Uri-Format) puts an account label in the path and the Base32 secret and settings in the query. Treat the entire string as a credential.

## Build a URI

[getKeyUri](../api/otp-io/functions/getKeyUri.md) accepts [UriOptions](../api/otp-io/type-aliases/UriOptions.md). Supply a counter for HOTP or a period in seconds as `stepSeconds` for TOTP. The class method `getUri(name, issuer)` uses the instance settings.

```ts
import { getKeyUri, importKey, parseKeyUri } from "otp-io";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const uri = getKeyUri({
  type: "hotp", secret, counter: 7,
  name: "alice@example.org", issuer: "Example"
});
const options = parseKeyUri(uri);
if (options.type === "hotp") console.log(options.counter); // 7
```

## Parse a URI

[parseKeyUri](../api/otp-io/functions/parseKeyUri.md) accepts a string or a `URL`. Inspect the discriminant `type` before using fields specific to each mode. The following URI contains only public test data.

```ts
import { HOTP, TOTP, parseKeyUri } from "otp-io";
import { hmac } from "otp-io/crypto";

const uri = "otpauth://totp/Example:alice?issuer=Example" +
  "&secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const options = parseKeyUri(uri);
const token = options.type === "hotp"
  ? new HOTP(hmac, options)
  : new TOTP(hmac, options);
console.log(options.name, options.issuer); // alice Example
```

## Validate labels and settings

Avoid colons in either field. They separate issuer and account. The library warns about embedded colons and uses an empty `issuer=` to preserve a bare name containing a colon. When both the prefix and query issuer are present they must agree.

Reject malformed input before saving it. Duplicate recognized fields, missing secrets, a missing HOTP counter or a TOTP counter all cause errors. Parsing a label does not authenticate its issuer.
