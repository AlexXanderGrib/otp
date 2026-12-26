[OTP io](../../README.md) / [otp-io](../README.md) / TOTP

# Class: TOTP

Generates and checks TOTP codes with a shared set of options.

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

Checks a code using the configured options and any per-call overrides.

#### Parameters

| Parameter    | Type                                                         |
| ------------ | ------------------------------------------------------------ |
| `code`       | `string`                                                     |
| `overrides?` | `Partial`\<[`TOTPOptions`](../type-aliases/TOTPOptions.md)\> |

#### Returns

`Promise`\<`boolean`\>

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

---

### getUri()

```ts
getUri(name, issuer): string;
```

Creates an enrollment URI for this account.

#### Parameters

| Parameter | Type     |
| --------- | -------- |
| `name`    | `string` |
| `issuer`  | `string` |

#### Returns

`string`
