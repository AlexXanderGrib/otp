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
