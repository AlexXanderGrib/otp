[OTP io](../../README.md) / [otp-io](../README.md) / importKey

# Function: importKey()

```ts
function importKey(base32text): SecretKey;
```

Imports a Base32 secret, with or without trailing padding.

## Parameters

| Parameter    | Type     |
| ------------ | -------- |
| `base32text` | `string` |

## Returns

[`SecretKey`](../classes/SecretKey.md)

## Throws

`Error` if the input contains invalid Base32 characters, length or padding.

## Throws

`RangeError` if the secret is empty.
