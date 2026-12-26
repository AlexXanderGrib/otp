[OTP io](../../README.md) / [otp-io](../README.md) / TOTP

# Class: TOTP

Generates and checks TOTP codes using a shared set of options.

## Constructors

### Constructor

```ts
new TOTP(options): TOTP;
```

Uses the built-in Web Crypto adapter.

#### Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `options` | [`TOTPOptions`](../type-aliases/TOTPOptions.md) |

#### Returns

`TOTP`

### Constructor

```ts
new TOTP(hmac, options): TOTP;
```

Uses a custom HMAC adapter.

#### Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `hmac`    | [`Hmac`](../type-aliases/Hmac.md)               |
| `options` | [`TOTPOptions`](../type-aliases/TOTPOptions.md) |

#### Returns

`TOTP`

## Properties

### options

```ts
options: TOTPOptions;
```

## Methods

### checkCode()

```ts
checkCode(code, overrides?): Promise<boolean>;
```

Returns whether the code matches within the same window as [TOTP.verify](#verify).

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `code`       | `string`                                                     |
| `overrides?` | `Partial`\<[`TOTPOptions`](../type-aliases/TOTPOptions.md)\> |

#### Returns

`Promise`\<`boolean`\>

---

### counter()

```ts
counter(overrides?): number;
```

Absolute time step since the Unix epoch.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `overrides?` | `Partial`\<[`TOTPOptions`](../type-aliases/TOTPOptions.md)\> |

#### Returns

`number`

---

### generateCode()

```ts
generateCode(overrides?): Promise<string>;
```

Generates a code using the configured options and any per-call overrides.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `overrides?` | `Partial`\<[`TOTPOptions`](../type-aliases/TOTPOptions.md)\> |

#### Returns

`Promise`\<`string`\>

#### Throws

`RangeError` if the date, period, secret, algorithm or digit count is invalid.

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

`RangeError` if the period, secret, algorithm or digit count is invalid.

#### Throws

`URIError` if the issuer or account contains an unpaired surrogate.

---

### progress()

```ts
progress(overrides?): number;
```

Fraction of the current step elapsed, from 0 inclusive to 1 exclusive.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `overrides?` | `Partial`\<[`TOTPOptions`](../type-aliases/TOTPOptions.md)\> |

#### Returns

`number`

---

### remaining()

```ts
remaining(overrides?): number;
```

Seconds until the next step, including fractional seconds. A new step starts with a full period left.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `overrides?` | `Partial`\<[`TOTPOptions`](../type-aliases/TOTPOptions.md)\> |

#### Returns

`number`

---

### verify()

```ts
verify(code, overrides?): Promise<VerificationResult | null>;
```

Checks the current time step and up to 10 steps on either side.
The closest match wins, preferring the earlier step on ties.
Returns the matched counter and offset, or null on a mismatch.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `code`       | `string`                                                     |
| `overrides?` | `Partial`\<[`TOTPOptions`](../type-aliases/TOTPOptions.md)\> |

#### Returns

`Promise`\<[`VerificationResult`](../type-aliases/VerificationResult.md) \| `null`\>

#### Throws

`RangeError` for invalid options or a window outside the integers 0–10.
