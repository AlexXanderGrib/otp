[OTP io](../../README.md) / [otp-io](../README.md) / hotp

# Function: hotp()

```ts
function hotp(hmac, options): Promise<string>;
```

Generates an HOTP code for the supplied secret and counter.

## Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `hmac`    | [`Hmac`](../type-aliases/Hmac.md)               |
| `options` | [`HOTPOptions`](../type-aliases/HOTPOptions.md) |

## Returns

`Promise`\<`string`\>
