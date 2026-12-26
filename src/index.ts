/**
 * Generate and check HOTP and TOTP codes, manage secrets and import enrollment URIs.
 * @module otp-io
 */

export { SecretKey } from "./key.js";
export {
  exportKey,
  generateKey,
  importKey,
  migratePaddedKey
} from "./key.actions.js";
export type { VerificationResult } from "./verify.js";
export type { Hmac } from "./crypto/hmac.js";
export { HmacAlgorithm, HmacKeyLength } from "./crypto/hmac.js";
export type { RandomBytes } from "./crypto/random.js";

export { hotp } from "./hotp.js";
export { HOTP } from "./hotp.class.js";
export type { HOTPOptions } from "./hotp.options.js";
export { getDefaultHOTPOptions } from "./hotp.options.js";

export { totp } from "./totp.js";
export { TOTP } from "./totp.class.js";
export type { TOTPOptions } from "./totp.options.js";
export { getDefaultTOTPOptions } from "./totp.options.js";

export { getKeyUri, parseKeyUri } from "./uri.js";
export type { UriOptions } from "./uri.js";
