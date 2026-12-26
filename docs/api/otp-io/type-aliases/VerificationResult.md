[OTP io](../../README.md) / [otp-io](../README.md) / VerificationResult

# Type Alias: VerificationResult

```ts
type VerificationResult = {
  counter: number;
  delta: number;
};
```

A match within the verification window. Store the counter per credential to prevent replay.

## Properties

### counter

```ts
counter: number;
```

Absolute HOTP counter or TOTP time step that produced the code.

---

### delta

```ts
delta: number;
```

Matched counter minus the requested counter or current time step.
