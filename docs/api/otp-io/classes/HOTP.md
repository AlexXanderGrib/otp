[OTP io](../../README.md) / [otp-io](../README.md) / HOTP

# Class: HOTP

Generates and checks HOTP codes with a shared set of options.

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

---

### increment()

```ts
increment(): number;
```

Advances the counter and returns its new value.

#### Returns

`number`
