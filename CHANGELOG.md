# Changelog

## 2.0.0 (2026-12-26)

- **Breaking** — Requires Node.js `^20.19.0 || >=22.12.0` or an ES2022 browser with Web Crypto. The package now ships only ES modules. Both `import` and synchronous `require()` work on supported Node.js versions. See [Upgrading to v2](./README.md#upgrading-to-v2).
- **Breaking** — Removed the TOTP `pad` option. Convert existing `pad: true` secrets with [`migratePaddedKey`](./README.md#migrate-repeated-totp-keys) using the original algorithm.
- Web Crypto is now the default for key generation and HOTP and TOTP operations. Explicit adapters and their import paths still work.
- Added `verify()` to both classes. It returns the matched counter and signed offset or `null`. HOTP accepts a forward window of 0–10 counters without advancing state.
- Added `TOTP.counter()`, `TOTP.remaining()` in seconds and `TOTP.progress()` as an elapsed fraction.
- Verification compares all digits of each valid candidate and checks the entire configured window for well-formed codes.
- Reduced the npm download by removing duplicate builds and entry point wrappers, minifying JavaScript and keeping source files and generated API pages in the repository.
- Updated the [homepage](https://otp.xxhax.com/), examples, development tools and CI actions.

## 1.3.0 (2026-12-13)

### Upgrading from 1.2.7

- Allow 32 Base32 characters for new secrets. `generateKey(randomBytes)` now generates 20 bytes, up from 10 bytes (16 characters). Existing secrets still work. Use `generateKey(randomBytes, 10)` if you need the previous size.
- Use named imports such as `import { TOTP } from "otp-io"`. The TypeScript declarations no longer advertise a default export that was missing at runtime.
- Check stored settings before upgrading. HOTP counters must be non-negative safe integers, TOTP periods must be positive safe integers in seconds, and `digits` must be an integer from 1 to 10. Empty secrets, malformed Base32, invalid dates and unsupported algorithms now cause errors. Handle rejected promises from `checkCode` separately from a mismatched code, which returns `false`.
- Keep `pad: true` for enrollments that rely on repeated keys. This option is deprecated. For new enrollments, use `generateKey(randomBytes, HmacKeyLength[algorithm])`. TOTP enrollment URIs now contain the same effective key used to generate codes.

### Added

- `parseKeyUri` reads HOTP and TOTP enrollment URIs. Account names and issuers containing colons round-trip through the library with a warning. Avoid colons for compatibility with authenticator apps.
- `TOTP.checkCode` accepts a `window` of 0–10 time steps in each direction. The default of 0 checks only the current step. Use 1 for manually entered codes when adjacent steps should be accepted.
- `HmacKeyLength` exposes recommended key sizes in bytes for SHA-1, SHA-256 and SHA-512.

### Fixed

- HOTP and TOTP preserve leading zeros and use the full counter, including values above 32 bits. Store codes as strings.
- The [Markdown API reference](https://github.com/AlexXanderGrib/otp/blob/main/docs/api/README.md) is generated from JSDoc and checked in CI and before publishing.

## 1.2.8 (2026-12-26)

- Reduced the npm download by bundling and minifying JavaScript and excluding source files, tests, coverage and contributor guides.
- Kept the 1.2.x API, including the 10-byte default for `generateKey`, CommonJS and ESM entry points, and Node.js and browser adapters.
- Updated the [homepage](https://otp.xxhax.com/), API reference, development tools and CI actions.
