import { getBigIntBytes } from "./bytes";
import type { Hmac } from "./crypto/hmac";
import type { HOTPOptions } from "./hotp.options";
import { resolveHOTPOptions } from "./options";

/**
 * Generates a fixed-width HOTP code for the supplied counter.
 * @throws `RangeError` if the counter is not a non-negative safe integer, the secret is
 * empty, the algorithm is unsupported, or digits is outside the integers 1–10.
 */
export async function hotp(hmac: Hmac, options: HOTPOptions): Promise<string> {
  return generateCode(hmac, resolveHOTPOptions(options));
}

/** @internal */
export async function generateCode(
  hmac: Hmac,
  { algorithm, secret, counter, digits }: Required<HOTPOptions>
): Promise<string> {
  const digest = await hmac(algorithm, secret.bytes, getBigIntBytes(counter));

  // RFC 4226 section 5.3, dynamic truncation within the returned byte view.
  const offset = digest[digest.length - 1] & 0xf;
  const view = new DataView(
    digest.buffer,
    digest.byteOffset,
    digest.byteLength
  );
  const binary = view.getUint32(offset) & 0x7f_ff_ff_ff;
  return binary.toString().slice(-digits).padStart(digits, "0");
}
