[OTP io](../../README.md) / [otp-io](../README.md) / TOTPOptions

# Type Alias: TOTPOptions

```ts
type TOTPOptions = {
  algorithm?: HmacAlgorithm;
  digits?: number;
  now?: Date;
  pad?: boolean;
  secret: SecretKey;
  stepSeconds?: number;
};
```

## Properties

### algorithm?

```ts
algorithm?: HmacAlgorithm;
```

Hash algorithms for generating new codes.

- Any other than `sha1` is not supported by Google Authenticator

#### Default

```ts
"sha1";
```

---

### digits?

```ts
digits?: number;
```

Count of digits.

- Any other than `6` is not supported by Google Authenticator

#### Default

```ts
6;
```

---

### now?

```ts
now?: Date;
```

Current date

#### Default

```ts
Date();
```

---

### pad?

```ts
pad?: boolean;
```

Enables padding of secret key.

- `true` - compatible with [RFC6238](https://www.ietf.org/rfc/rfc6238.txt)
- `false` - compatible with Google Authenticator

#### Default

```ts
false;
```

---

### secret

```ts
secret: SecretKey;
```

Secret key

---

### stepSeconds?

```ts
stepSeconds?: number;
```

Interval in seconds between code generation

- Any other than `30` is not supported by Google Authenticator

#### Default

```ts
30;
```
