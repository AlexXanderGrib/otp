import { withHmac } from "./crypto/adapter.js";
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
export function totp(options: TOTPOptions): Promise<string>;
/** Generates a code using a custom HMAC adapter. */
export function totp(hmac: Hmac, options: TOTPOptions): Promise<string>;
export async function totp(
  ...args: [TOTPOptions] | [Hmac, TOTPOptions]
): Promise<string> {
  const [hmac, options] = withHmac(args);
  return generateCode(hmac, getTimeStepOptions(options));
}

/** @internal */
export function getTimeStepOptions(
  options: TOTPOptions
): Required<HOTPOptions> {
  const merged = resolveTOTPOptions(options);
  const { algorithm, digits, window, secret } = merged;
  return {
    secret: new SecretKey(new Uint8Array(secret.bytes)),
    algorithm,
    digits,
    window,
    counter: clock(merged).counter
  };
}

/** @internal */
export function clock({ now, stepSeconds }: Required<TOTPOptions>) {
  const time = now?.getTime?.();
  if (!Number.isFinite(time) || time < 0) {
    throw new RangeError("now must be a valid date at or after the Unix epoch");
  }
  const period = stepSeconds * 1000;
  const elapsed = time % period;
  return {
    counter: Math.floor(time / period),
    remaining: (period - elapsed) / 1000,
    progress: elapsed / period
  };
}
