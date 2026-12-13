/**
 * Generate and check HOTP and TOTP codes, manage secrets and import enrollment URIs.
 * @module otp-io
 */

export { SecretKey } from "./key";
export { exportKey, generateKey, importKey } from "./key.actions";
export type { Hmac } from "./crypto/hmac";
export { HmacAlgorithm, HmacKeyLength } from "./crypto/hmac";
export type { RandomBytes } from "./crypto/random";

export { hotp } from "./hotp";
export { HOTP } from "./hotp.class";
export type { HOTPOptions } from "./hotp.options";
export { getDefaultHOTPOptions } from "./hotp.options";

export { totp } from "./totp";
export { TOTP } from "./totp.class";
export type { TOTPOptions } from "./totp.options";
export { getDefaultTOTPOptions } from "./totp.options";

export { getKeyUri, parseKeyUri } from "./uri";
export type { UriOptions } from "./uri";
