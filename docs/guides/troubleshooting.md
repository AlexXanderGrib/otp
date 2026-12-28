# Troubleshooting OTP verification

First reproduce the [quick start](index.md#try-it-out) with its fixed public inputs. Keep real keys, URIs and codes out of debugging output and bug reports.

## A valid code returns false

- Keep the code as a string. A numeric input can drop leading zeros. Prefer a text field with `inputmode="numeric"`.
- Check that the account uses the expected algorithm, digits and mode. Decode Base32 with [importKey](../api/otp-io/functions/importKey.md) before verification.
- For TOTP, check device and server clocks. JavaScript dates take milliseconds while `stepSeconds` takes seconds. Remove fixed test dates in production and review the [clock window](totp.md#allow-for-clock-drift).
- For HOTP, check the [stored counter](hotp.md#persist-the-next-counter). A per-call override leaves instance options unchanged.

## Verification throws

Invalid secrets, counters, windows or dates can cause a rejected promise. Await the check in a try block. Deny access on error and report the configuration issue without including sensitive inputs.

```ts
import { TOTP, importKey } from "otp-io";

export async function check(base32: string, code: string) {
  try {
    const token = new TOTP({ secret: importKey(base32) });
    return await token.checkCode(code);
  } catch {
    // Record a configuration or adapter failure without inputs.
    return false;
  }
}
```

## The browser cannot resolve crypto

Check `globalThis.isSecureContext` and `globalThis.crypto?.subtle`. If a bundler tries to load Node built-ins, import [the Web Crypto adapter](runtimes.md#browser) explicitly. Install the package in the project before resolving bare module imports.

## The app rejects a QR code

Pass the raw URI to a local QR renderer exactly once. Check for [issuer mismatches](uris.md#validate-labels-and-settings) or embedded colons. Start with the default TOTP settings and a new pending enrollment.

Use the [2FA QR code generator](otpauth-qr-code.md) to test a setup link and preview the QR code with sample data.

Scan the public example as a test entry. Find `alice` under `Example` and compare its six digits with the [live TOTP example](2fa-generator.md) during the same 30-second interval. Delete the test entry afterwards.
