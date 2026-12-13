[OTP io](../../README.md) / [otp-io](../README.md) / Hmac

# Type Alias: Hmac

```ts
type Hmac = (algorithm, key, message) => Promise<Uint8Array>;
```

Computes the raw HMAC digest of a message using the supplied key.

## Parameters

| Parameter   | Type                                |
| ----------- | ----------------------------------- |
| `algorithm` | [`HmacAlgorithm`](HmacAlgorithm.md) |
| `key`       | `Uint8Array`                        |
| `message`   | `Uint8Array`                        |

## Returns

`Promise`\<`Uint8Array`\>
