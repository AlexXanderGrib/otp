[OTP io](../../README.md) / [otp-io](../README.md) / generateKey

# Function: generateKey()

```ts
function generateKey(random, size?): SecretKey;
```

Generates a secret using the supplied random byte generator.

## Parameters

| Parameter | Type                                            | Default value        | Description                                             |
| --------- | ----------------------------------------------- | -------------------- | ------------------------------------------------------- |
| `random`  | [`RandomBytes`](../type-aliases/RandomBytes.md) | `undefined`          | -                                                       |
| `size?`   | `number`                                        | `HmacKeyLength.sha1` | Number of bytes to generate. Defaults to 20 (160 bits). |

## Returns

[`SecretKey`](../classes/SecretKey.md)

## Throws

`RangeError` if size is not a positive safe integer or the
generator returns a different number of bytes.
