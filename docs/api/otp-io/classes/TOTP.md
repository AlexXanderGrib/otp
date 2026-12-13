[OTP io](../../README.md) / [otp-io](../README.md) / TOTP

# Class: TOTP

Generates and checks TOTP codes using a shared set of options.

## Constructors

### Constructor

```ts
new TOTP(_hmac, options): TOTP;
```

Stores the crypto adapter and options for subsequent calls.

#### Parameters

| Parameter | Type                                            |
| --------- | ----------------------------------------------- |
| `_hmac`   | [`Hmac`](../type-aliases/Hmac.md)               |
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

Checks the current time step and up to `window` earlier and later steps.
The default window is zero. Overrides apply to this check only.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `code`       | `string`                                                     |
| `overrides?` | `Partial`\<[`TOTPOptions`](../type-aliases/TOTPOptions.md)\> |

#### Returns

`Promise`\<`boolean`\>

#### Throws

`RangeError` if the window is outside the integers 0–10.

#### Throws

`RangeError` if the date, period, secret, algorithm or digit count is invalid.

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
