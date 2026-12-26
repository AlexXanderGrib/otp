import { HmacAlgorithm } from "./crypto/hmac.js";
import { SecretKey } from "./key.js";

/** Shared secret, event counter and formatting options for HOTP. */
export type HOTPOptions = {
  /**
   * Secret key
   */
  secret: SecretKey;

  /**
   * Incrementing counter. From 0 to Number.MAX_SAFE_INTEGER (53 bits)
   */
  counter: number;

  /**
   * Number of additional counters to check ahead, an integer from 0 to 10.
   * Verification never changes the stored counter.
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
};

/** Returns the HOTP defaults with an empty placeholder secret. */
export function getDefaultHOTPOptions(): Required<HOTPOptions> {
  return {
    algorithm: HmacAlgorithm.SHA1,
    digits: 6,
    counter: 0,
    window: 0,
    secret: new SecretKey(new Uint8Array())
  };
}
