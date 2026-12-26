[OTP io](../README.md) / otp-io

# otp-io

Generate and check HOTP and TOTP codes, manage secrets and build enrollment URIs.

## Classes

| Class                             | Description                                                   |
| --------------------------------- | ------------------------------------------------------------- |
| [HOTP](classes/HOTP.md)           | Generates and checks HOTP codes with a shared set of options. |
| [SecretKey](classes/SecretKey.md) | A shared secret represented by its raw bytes.                 |
| [TOTP](classes/TOTP.md)           | Generates and checks TOTP codes with a shared set of options. |

## Type Aliases

| Type Alias                                     | Description                                                       |
| ---------------------------------------------- | ----------------------------------------------------------------- |
| [Hmac](type-aliases/Hmac.md)                   | Computes the raw HMAC digest of a message using the supplied key. |
| [HmacAlgorithm](type-aliases/HmacAlgorithm.md) | Lowercase algorithm identifier passed to the HMAC adapter.        |
| [HOTPOptions](type-aliases/HOTPOptions.md)     | -                                                                 |
| [RandomBytes](type-aliases/RandomBytes.md)     | Returns the requested number of cryptographically random bytes.   |
| [TOTPOptions](type-aliases/TOTPOptions.md)     | -                                                                 |
| [UriOptions](type-aliases/UriOptions.md)       | -                                                                 |

## Variables

| Variable                                    | Description                                         |
| ------------------------------------------- | --------------------------------------------------- |
| [HmacAlgorithm](variables/HmacAlgorithm.md) | Hash algorithms supported by the built-in adapters. |

## Functions

| Function                                                    | Description                                                                        |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [exportKey](functions/exportKey.md)                         | Exports a secret as unpadded Base32.                                               |
| [generateKey](functions/generateKey.md)                     | Generates a secret using the supplied random byte generator. Defaults to 10 bytes. |
| [getDefaultHOTPOptions](functions/getDefaultHOTPOptions.md) | Returns the HOTP defaults with an empty placeholder secret.                        |
| [getDefaultTOTPOptions](functions/getDefaultTOTPOptions.md) | Returns the TOTP defaults with an empty placeholder secret.                        |
| [getKeyUri](functions/getKeyUri.md)                         | Creates an otpauth enrollment URI containing the shared secret.                    |
| [hotp](functions/hotp.md)                                   | Generates an HOTP code for the supplied secret and counter.                        |
| [importKey](functions/importKey.md)                         | Imports a Base32 secret.                                                           |
| [totp](functions/totp.md)                                   | Generates a TOTP code for the supplied secret and time.                            |
