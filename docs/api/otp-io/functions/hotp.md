[OTP io](../../README.md) / [otp-io](../README.md) / hotp

# Function: hotp()

```ts
function hotp(hmac, options): Promise<string>;
```

Generates a fixed-width HOTP code for the supplied counter.

## Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `hmac`    | [`Hmac`](../type-aliases/Hmac.md)               |
| `options` | [`HOTPOptions`](../type-aliases/HOTPOptions.md) |

## Returns

`Promise`\<`string`\>

## Throws

`RangeError` if the counter is not a non-negative safe integer, the secret is
empty, the algorithm is unsupported, or digits is outside the integers 1–10.
