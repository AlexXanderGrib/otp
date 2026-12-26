[OTP io](../../README.md) / [otp-io](../README.md) / HOTPOptions

# Type Alias: HOTPOptions

```ts
type HOTPOptions = {
  algorithm?: HmacAlgorithm;
  counter: number;
  digits?: number;
  secret: SecretKey;
  window?: number;
};
```

Shared secret, event counter and formatting options for HOTP.

## Properties

### algorithm?

```ts
algorithm?: HmacAlgorithm;
```

Hash algorithms for generating new codes.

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

Number of digits, an integer from 1 to 10.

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

---

### window?

```ts
window?: number;
```

Number of additional counters to check ahead, an integer from 0 to 10.
Verification never changes the stored counter.

#### Default

```ts
0;
```
