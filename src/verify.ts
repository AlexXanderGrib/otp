import type { Hmac } from "./crypto/hmac.js";
import { generateCode } from "./hotp.js";
import type { HOTPOptions } from "./hotp.options.js";

/** A match within the verification window. Store the counter per credential to prevent replay. */
export type VerificationResult = {
  /** Absolute HOTP counter or TOTP time step that produced the code. */
  counter: number;
  /** Matched counter minus the requested counter or current time step. */
  delta: number;
};

// Web Crypto has no timingSafeEqual. Compare every digit without a prefix-dependent exit.
function equalDigits(left: Uint8Array, right: Uint8Array): boolean {
  let difference = 0;
  for (let i = 0; i < left.length; i++) {
    difference |= left[i] ^ right[i];
  }
  return difference === 0;
}

/** @internal */
export async function verifyCode(
  hmac: Hmac,
  code: string,
  options: Required<HOTPOptions>,
  direction: "forward" | "both"
): Promise<VerificationResult | null> {
  const { window = 0, digits } = options;
  if (!Number.isInteger(window) || window < 0 || window > 10) {
    throw new RangeError("window must be an integer from 0 to 10");
  }
  if (
    typeof code !== "string" ||
    code.length !== digits ||
    /[^0-9]/.test(code)
  ) {
    return null;
  }

  const compare =
    globalThis.process?.getBuiltinModule?.("node:crypto")?.timingSafeEqual ??
    equalDigits;
  const encoder = new TextEncoder();
  const input = encoder.encode(code);
  let match: VerificationResult | null = null;
  // Always check the full valid window. Prefer the current counter, then the
  // nearest match, checking the earlier step first for equidistant TOTP codes.
  for (let distance = 0; distance <= window; distance++) {
    const offsets =
      direction === "both" && distance > 0 ? [-distance, distance] : [distance];
    for (const delta of offsets) {
      const counter = options.counter + delta;
      if (counter < 0 || !Number.isSafeInteger(counter)) continue;
      const candidate = await generateCode(hmac, { ...options, counter });
      if (compare(input, encoder.encode(candidate)) && match === null) {
        match = { counter, delta };
      }
    }
  }
  return match;
}
