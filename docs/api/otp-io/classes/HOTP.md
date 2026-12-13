[OTP io](../../README.md) / [otp-io](../README.md) / HOTP

# Class: HOTP

Generates and checks HOTP codes using a shared set of options.

## Constructors

### Constructor

```ts
new HOTP(_hmac, options): HOTP;
```

Stores the crypto adapter and options for subsequent calls.

#### Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `_hmac`   | [`Hmac`](../type-aliases/Hmac.md)               |
| `options` | [`HOTPOptions`](../type-aliases/HOTPOptions.md) |

#### Returns

`HOTP`

## Properties

### options

```ts
options: HOTPOptions;
```

## Methods

### checkCode()

```ts
checkCode(code, overrides?): Promise<boolean>;
```

Checks a code using the configured options and any per-call overrides.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `code`       | `string`                                                     |
| `overrides?` | `Partial`\<[`HOTPOptions`](../type-aliases/HOTPOptions.md)\> |

#### Returns

`Promise`\<`boolean`\>

#### Throws

`RangeError` if the counter, secret, algorithm or digit count is invalid.

---

### generateCode()

```ts
generateCode(overrides?): Promise<string>;
```

Generates a code using the configured options and any per-call overrides.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `overrides?` | `Partial`\<[`HOTPOptions`](../type-aliases/HOTPOptions.md)\> |

#### Returns

`Promise`\<`string`\>

#### Throws

`RangeError` if the counter, secret, algorithm or digit count is invalid.

---

### getUri()

```ts
getUri(name, issuer): string;
```

Creates an enrollment URI for this account.
Warns when the account name or issuer contains a colon.

#### Parameters

| Parameter | Type     |
| --------- | -------- |
| `name`    | `string` |
| `issuer`  | `string` |

#### Returns

`string`

#### Throws

`RangeError` if the counter, secret, algorithm or digit count is invalid.

#### Throws

`URIError` if the issuer or account contains an unpaired surrogate.

---

### increment()

```ts
increment(): number;
```

Advances the counter and returns its new value.

#### Returns

`number`

#### Throws

`RangeError` if the current or next counter is outside the non-negative safe integers.
