import type { Hmac } from "./crypto/hmac.js";
import { generateCode } from "./hotp.js";
import type { HOTPOptions } from "./hotp.options.js";
import { SecretKey } from "./key.js";
import { resolveTOTPOptions } from "./options.js";
import type { TOTPOptions } from "./totp.options.js";

/**
 * Generates a TOTP code using elapsed time steps since the Unix epoch.
 * @throws `RangeError` if the time is invalid or before the Unix epoch,
 * stepSeconds is not a positive safe integer, the secret is empty, the
 * algorithm is unsupported, or digits is outside the integers 1–10.
 */
export async function totp(hmac: Hmac, options: TOTPOptions): Promise<string> {
  return generateCode(hmac, getTimeStepOptions(options));
}

/** @internal */
export function getTimeStepOptions(
  options: TOTPOptions
): Required<HOTPOptions> {
  const { secret, algorithm, digits, now, stepSeconds } =
    resolveTOTPOptions(options);
  const time = now?.getTime?.();
  if (!Number.isFinite(time) || time < 0) {
    throw new RangeError("now must be a valid date at or after the Unix epoch");
  }

  return {
    secret: new SecretKey(new Uint8Array(secret.bytes)),
    algorithm,
    digits,
    counter: Math.floor(time / 1000 / stepSeconds)
  };
}
