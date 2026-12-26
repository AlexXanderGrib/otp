[OTP io](../../README.md) / [otp-io](../README.md) / TOTPOptions

# Type Alias: TOTPOptions

```ts
type TOTPOptions = {
  algorithm?: HmacAlgorithm;
  digits?: number;
  now?: Date;
  secret: SecretKey;
  stepSeconds?: number;
  window?: number;
};
```

Shared secret, time step, verification window and formatting options for TOTP.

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

### now?

```ts
now?: Date;
```

Current date at or after the Unix epoch.

#### Default

```ts
Date();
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

Time step in whole seconds, a positive safe integer.

#### Default

```ts
30;
```

---

### window?

```ts
window?: number;
```

Number of code steps accepted in each direction by [TOTP.checkCode](../classes/TOTP.md#checkcode).
Use an integer from 0 to 10. Each step lasts `stepSeconds` seconds.
Zero accepts only the current step.
For manually entered codes, use 1 to also accept the previous and next steps.

#### Default

```ts
0;
```
