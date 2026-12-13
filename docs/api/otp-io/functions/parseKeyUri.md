[OTP io](../../README.md) / [otp-io](../README.md) / parseKeyUri

# Function: parseKeyUri()

```ts
function parseKeyUri(uri): UriOptions;
```

Parses an otpauth enrollment URI into options for [HOTP](../classes/HOTP.md) or [TOTP](../classes/TOTP.md).
Returns an empty issuer when both the label prefix and issuer parameter are absent.
Warns when the decoded account name or issuer contains a colon.
The default algorithm is SHA-1, with six digits and a 30-second TOTP period.

## Parameters

| Parameter | Type              |
| --------- | ----------------- |
| `uri`     | `string` \| `URL` |

## Returns

[`UriOptions`](../type-aliases/UriOptions.md)

## Throws

`TypeError` for invalid URLs, labels, issuers, duplicate fields or missing secrets.

## Throws

`URIError` for invalid percent encoding in the account label.

## Throws

`RangeError` for invalid algorithms, digits, counters or periods, or a missing HOTP counter.

## Throws

`Error` for malformed Base32 secrets.
