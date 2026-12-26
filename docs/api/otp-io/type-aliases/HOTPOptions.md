[OTP io](../../README.md) / [otp-io](../README.md) / HOTPOptions

# Type Alias: HOTPOptions

```ts
type HOTPOptions = {
  algorithm?: HmacAlgorithm;
  counter: number;
  digits?: number;
  secret: SecretKey;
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

### counter

```ts
counter: number;
```

Incrementing counter. From 0 to Number.MAX_SAFE_INTEGER (53 bits)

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

### secret

```ts
secret: SecretKey;
```

Secret key
