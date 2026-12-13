[OTP io](../../README.md) / [otp-io](../README.md) / UriOptions

# Type Alias: UriOptions

```ts
type UriOptions =
  | ({
      type: "hotp";
    } & {
      issuer: string;
      name: string;
    } & HOTPOptions)
  | ({
      type: "totp";
    } & {
      issuer: string;
      name: string;
    } & TOTPOptions);
```

An account name and issuer together with either `type: "hotp"` and
[HOTPOptions](HOTPOptions.md), or `type: "totp"` and [TOTPOptions](TOTPOptions.md).
Use an empty issuer for a label that only contains the account name.
