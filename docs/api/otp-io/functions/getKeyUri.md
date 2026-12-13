[OTP io](../../README.md) / [otp-io](../README.md) / getKeyUri

# Function: getKeyUri()

```ts
function getKeyUri(options): string;
```

Builds an otpauth URI with the same effective key used for code generation.
Warns when a colon in the account name or issuer makes the label ambiguous.

## Parameters

| Parameter | Type                                          |
| --------- | --------------------------------------------- |
| `options` | [`UriOptions`](../type-aliases/UriOptions.md) |

## Returns

`string`

## Throws

`RangeError` if the type or algorithm is unsupported, the secret is
empty, digits is outside the integers 1–10, the HOTP counter is not a
non-negative safe integer, or the TOTP period is not a positive safe integer.

## Throws

`URIError` if the issuer or account contains an unpaired surrogate.
