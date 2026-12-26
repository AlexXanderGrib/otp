[OTP io](../../README.md) / [otp-io](../README.md) / totp

# Function: totp()

```ts
function totp(hmac, options): Promise<string>;
```

Generates a TOTP code for the supplied secret and time.

## Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `hmac`    | [`Hmac`](../type-aliases/Hmac.md)               |
| `options` | [`TOTPOptions`](../type-aliases/TOTPOptions.md) |

## Returns

`Promise`\<`string`\>
