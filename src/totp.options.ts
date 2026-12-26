import { HmacAlgorithm } from "./crypto/hmac.js";
import { SecretKey } from "./key.js";

/** Shared secret, time step, verification window and formatting options for TOTP. */
export type TOTPOptions = {
  /**
   * Secret key
   */
  secret: SecretKey;

  /**
   * Time step in whole seconds, a positive safe integer.
   * @default 30
   */
  stepSeconds?: number;

  /**
   * Current date at or after the Unix epoch.
   * @default Date()
   */
  now?: Date;

  /**
   * Number of code steps accepted in each direction by {@link TOTP.checkCode}.
   * Use an integer from 0 to 10. Each step lasts `stepSeconds` seconds.
   * Zero accepts only the current step.
   * For manually entered codes, use 1 to also accept the previous and next steps.
   * @default 0
   */
  window?: number;

  /**
   * Number of digits, an integer from 1 to 10.
   * @default 6
   */
  digits?: number;

  /**
   * Hash algorithms for generating new codes.
   * @default "sha1"
   */
  algorithm?: HmacAlgorithm;

  /**
   * Repeats a short secret to the HMAC output length before generating codes.
   * @default false
   * @deprecated For new enrollments, use a properly sized random key from
   * `generateKey(randomBytes, HmacKeyLength[algorithm])`. Keep this option
   * enabled for existing enrollments that rely on key repetition.
   */
  pad?: boolean;
};

/** Returns the TOTP defaults with an empty placeholder secret. */
export function getDefaultTOTPOptions(): Required<TOTPOptions> {
  return {
    algorithm: HmacAlgorithm.SHA1,
    digits: 6,
    now: new Date(),
    secret: new SecretKey(new Uint8Array()),
    stepSeconds: 30,
    window: 0,
    pad: false
  };
}
