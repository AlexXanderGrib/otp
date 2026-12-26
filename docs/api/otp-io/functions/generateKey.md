[OTP io](../../README.md) / [otp-io](../README.md) / generateKey

# Function: generateKey()

## Call Signature

```ts
function generateKey(size?): SecretKey;
```

Generates a secret using Web Crypto.

### Parameters

| Parameter | Type     | Description                                             |
| --------- | -------- | ------------------------------------------------------- |
| `size?`   | `number` | Number of bytes to generate. Defaults to 20 (160 bits). |

### Returns

[`SecretKey`](../classes/SecretKey.md)

### Throws

`RangeError` if size is not a positive safe integer.

### Throws

`DOMException` if size exceeds the Web Crypto limit of 65,536 bytes.

## Call Signature

```ts
function generateKey(random, size?): SecretKey;
```

Generates a secret using a custom random byte generator. Defaults to 20 bytes.

### Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `random`  | [`RandomBytes`](../type-aliases/RandomBytes.md) |
| `size?`   | `number`                                        |

### Returns

[`SecretKey`](../classes/SecretKey.md)

### Throws

`RangeError` if size is not a positive safe integer or the
generator returns a different number of bytes.
