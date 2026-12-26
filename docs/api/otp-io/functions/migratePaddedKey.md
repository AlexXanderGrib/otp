[OTP io](../../README.md) / [otp-io](../README.md) / migratePaddedKey

# Function: migratePaddedKey()

```ts
function migratePaddedKey(secret, algorithm?): SecretKey;
```

Converts a v1 TOTP secret that used `pad: true` to its effective key.
Pass the original algorithm (SHA-1 by default). Keys already at or above
the required size are returned unchanged. Repetition adds no entropy.

## Parameters

| Parameter    | Type                                                | Default value        |
| ------------ | --------------------------------------------------- | -------------------- |
| `secret`     | [`SecretKey`](../classes/SecretKey.md)              | `undefined`          |
| `algorithm?` | [`HmacAlgorithm`](../type-aliases/HmacAlgorithm.md) | `HmacAlgorithm.SHA1` |

## Returns

[`SecretKey`](../classes/SecretKey.md)

## Throws

`RangeError` for an empty key or unsupported algorithm.
