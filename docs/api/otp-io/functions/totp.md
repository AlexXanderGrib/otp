[OTP io](../../README.md) / [otp-io](../README.md) / totp

# Function: totp()

## Call Signature

```ts
function totp(options): Promise<string>;
```

Generates a TOTP code using elapsed time steps since the Unix epoch.

### Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `options` | [`TOTPOptions`](../type-aliases/TOTPOptions.md) |

### Returns

`Promise`\<`string`\>

### Throws

`RangeError` if the time is invalid or before the Unix epoch,
stepSeconds is not a positive safe integer, the secret is empty, the
algorithm is unsupported, or digits is outside the integers 1–10.

## Call Signature

```ts
function totp(hmac, options): Promise<string>;
```

Generates a code using a custom HMAC adapter.

### Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `hmac`    | [`Hmac`](../type-aliases/Hmac.md)               |
| `options` | [`TOTPOptions`](../type-aliases/TOTPOptions.md) |

### Returns

`Promise`\<`string`\>
