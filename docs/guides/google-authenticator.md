# Set up Google Authenticator

Pair an authenticator app with an account using a TOTP enrollment URI. Use the default SHA-1, six digits and 30-second period for broad compatibility. Some apps ignore custom settings.

## Create an enrollment

On the server, generate a fresh secret for each account and device. Keep it in protected pending storage until the user proves they can generate a code. Use a stable issuer and a recognizable account label.

```ts
import { generateKey, getKeyUri } from "otp-io";
import { randomBytes } from "otp-io/crypto-node";

const secret = generateKey(randomBytes);
const uri = getKeyUri({
  type: "totp",
  secret,
  issuer: "Example",
  name: "alice@example.org"
});
```

[generateKey](../api/otp-io/functions/generateKey.md) defaults to 20 random bytes. For other algorithms use [HmacKeyLength](../api/otp-io/variables/HmacKeyLength.md) to select the recommended length.

## Pair the device

1. Render the URI as a QR code inside your application. The library returns a string and leaves QR rendering to you.
2. Display the QR code only in the authenticated enrollment session over HTTPS. In Google Authenticator, choose **Add a code** and scan it.
3. For manual entry, show the issuer, account and the Base32 value from [exportKey](../api/otp-io/functions/exportKey.md). Choose time-based mode.

The QR image and URI both disclose the key. Keep them out of third-party QR generators, logs, analytics, browser history and caches.

## Confirm the first code

Read the pending key from the server session. Ask the user for the six-digit code from the new entry.

```ts
import { TOTP, type SecretKey } from "otp-io";
import { hmac } from "otp-io/crypto-node";

export function confirmEnrollment(key: SecretKey, code: string) {
  return new TOTP(hmac, { secret: key }).checkCode(code);
}
```

Await the result. On success, activate the pending key, consume the code and provide a recovery method. Expire unused pending enrollments and throttle retries. See [TOTP verification](totp.md#verify-on-the-server) for later sign-ins.

Use the [2FA QR code generator](otpauth-qr-code.md) to test a setup link and preview the QR code with sample data.
