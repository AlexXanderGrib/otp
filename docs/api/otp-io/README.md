[OTP io](../README.md) / otp-io

# otp-io

Generate and check HOTP and TOTP codes, manage secrets and import enrollment URIs.

## Classes

| Class                             | Description                                                    |
| --------------------------------- | -------------------------------------------------------------- |
| [HOTP](classes/HOTP.md)           | Generates and checks HOTP codes using a shared set of options. |
| [SecretKey](classes/SecretKey.md) | A shared secret represented by its raw bytes.                  |
| [TOTP](classes/TOTP.md)           | Generates and checks TOTP codes using a shared set of options. |

## Type Aliases

| Type Alias                                               | Description                                                                                                                                                                                                                                           |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Hmac](type-aliases/Hmac.md)                             | Computes the raw HMAC digest of a message using the supplied key.                                                                                                                                                                                     |
| [HmacAlgorithm](type-aliases/HmacAlgorithm.md)           | Lowercase algorithm identifier passed to the HMAC adapter.                                                                                                                                                                                            |
| [HOTPOptions](type-aliases/HOTPOptions.md)               | Shared secret, event counter and formatting options for HOTP.                                                                                                                                                                                         |
| [RandomBytes](type-aliases/RandomBytes.md)               | Returns the requested number of cryptographically random bytes.                                                                                                                                                                                       |
| [TOTPOptions](type-aliases/TOTPOptions.md)               | Shared secret, time step, verification window and formatting options for TOTP.                                                                                                                                                                        |
| [UriOptions](type-aliases/UriOptions.md)                 | An account name and issuer together with either `type: "hotp"` and [HOTPOptions](type-aliases/HOTPOptions.md), or `type: "totp"` and [TOTPOptions](type-aliases/TOTPOptions.md). Use an empty issuer for a label that only contains the account name. |
| [VerificationResult](type-aliases/VerificationResult.md) | A match within the verification window. Store the counter per credential to prevent replay.                                                                                                                                                           |

## Variables

| Variable                                    | Description                                                     |
| ------------------------------------------- | --------------------------------------------------------------- |
| [HmacAlgorithm](variables/HmacAlgorithm.md) | Hash algorithms supported by the built-in adapters.             |
| [HmacKeyLength](variables/HmacKeyLength.md) | Recommended secret lengths in bytes, indexed by HMAC algorithm. |

## Functions

| Function                                                    | Description                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [exportKey](functions/exportKey.md)                         | Exports a secret as unpadded Base32.                                                                                                                                                                                                                                                                                                   |
| [generateKey](functions/generateKey.md)                     | Generates a secret using Web Crypto.                                                                                                                                                                                                                                                                                                   |
| [getDefaultHOTPOptions](functions/getDefaultHOTPOptions.md) | Returns the HOTP defaults with an empty placeholder secret.                                                                                                                                                                                                                                                                            |
| [getDefaultTOTPOptions](functions/getDefaultTOTPOptions.md) | Returns the TOTP defaults with an empty placeholder secret.                                                                                                                                                                                                                                                                            |
| [getKeyUri](functions/getKeyUri.md)                         | Builds an otpauth URI with the same effective key used for code generation. Warns when a colon in the account name or issuer makes the label ambiguous.                                                                                                                                                                                |
| [hotp](functions/hotp.md)                                   | Generates a fixed-width HOTP code for the supplied counter.                                                                                                                                                                                                                                                                            |
| [importKey](functions/importKey.md)                         | Imports a Base32 secret, with or without trailing padding.                                                                                                                                                                                                                                                                             |
| [migratePaddedKey](functions/migratePaddedKey.md)           | Converts a v1 TOTP secret that used `pad: true` to its effective key. Pass the original algorithm (SHA-1 by default). Keys already at or above the required size are returned unchanged. Repetition adds no entropy.                                                                                                                   |
| [parseKeyUri](functions/parseKeyUri.md)                     | Parses an otpauth enrollment URI into options for [HOTP](classes/HOTP.md) or [TOTP](classes/TOTP.md). Returns an empty issuer when both the label prefix and issuer parameter are absent. Warns when the decoded account name or issuer contains a colon. The default algorithm is SHA-1, with six digits and a 30-second TOTP period. |
| [totp](functions/totp.md)                                   | Generates a TOTP code using elapsed time steps since the Unix epoch.                                                                                                                                                                                                                                                                   |
