import { type HmacAlgorithm, HmacKeyLength } from "./crypto/hmac.js";
import { getDefaultHOTPOptions, type HOTPOptions } from "./hotp.options.js";
import { getDefaultTOTPOptions, type TOTPOptions } from "./totp.options.js";

export function isHmacAlgorithm(value: string): value is HmacAlgorithm {
  return Object.prototype.hasOwnProperty.call(HmacKeyLength, value);
}

function validateOptions(
  options: Required<HOTPOptions> | Required<TOTPOptions>
) {
  const { secret, algorithm, digits } = options;

  if (!secret?.bytes?.length) {
    throw new RangeError("The secret must contain at least one byte");
  }

  if (!Number.isInteger(digits) || digits < 1 || digits > 10) {
    throw new RangeError("digits must be an integer from 1 to 10");
  }

  if (!isHmacAlgorithm(algorithm)) {
    throw new RangeError("Unsupported HMAC algorithm");
  }
}

export function validateCounter(counter: number): void {
  if (!Number.isSafeInteger(counter) || counter < 0) {
    throw new RangeError("counter must be a non-negative safe integer");
  }
}

export function resolveHOTPOptions(
  options: HOTPOptions
): Required<HOTPOptions> {
  const merged = { ...getDefaultHOTPOptions(), ...options };
  validateOptions(merged);
  validateCounter(merged.counter);
  return merged;
}

export function resolveTOTPOptions(
  options: TOTPOptions
): Required<TOTPOptions> {
  const merged = { ...getDefaultTOTPOptions(), ...options };
  validateOptions(merged);

  if (!Number.isSafeInteger(merged.stepSeconds) || merged.stepSeconds <= 0) {
    throw new RangeError("stepSeconds must be a positive safe integer");
  }

  if ("pad" in merged && merged.pad) {
    throw new RangeError(
      "pad was removed. Convert the secret with migratePaddedKey first."
    );
  }
  return merged;
}
