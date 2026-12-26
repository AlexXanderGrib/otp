[OTP io](../../README.md) / [otp-io](../README.md) / generateKey

# Function: generateKey()

```ts
function generateKey(random, size?): SecretKey;
```

Generates a secret using the supplied random byte generator. Defaults to 10 bytes.

## Parameters

| Parameter | Type                                            | Default value |
| --------- | ----------------------------------------------- | ------------- |
| `random`  | [`RandomBytes`](../type-aliases/RandomBytes.md) | `undefined`   |
| `size?`   | `number`                                        | `10`          |

## Returns

[`SecretKey`](../classes/SecretKey.md)
