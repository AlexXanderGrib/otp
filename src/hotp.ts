import { withHmac } from "./crypto/adapter.js";
import type { Hmac } from "./crypto/hmac.js";
import type { HOTPOptions } from "./hotp.options.js";
import { resolveHOTPOptions } from "./options.js";

/**
 * Generates a fixed-width HOTP code for the supplied counter.
 * @throws `RangeError` if the counter is not a non-negative safe integer, the secret is
 * empty, the algorithm is unsupported, or digits is outside the integers 1–10.
 */
export function hotp(options: HOTPOptions): Promise<string>;
/** Generates a code using a custom HMAC adapter. */
export function hotp(hmac: Hmac, options: HOTPOptions): Promise<string>;
export async function hotp(
  ...args: [HOTPOptions] | [Hmac, HOTPOptions]
): Promise<string> {
  const [hmac, options] = withHmac(args);
  return generateCode(hmac, resolveHOTPOptions(options));
}

/** @internal */
export async function generateCode(
  hmac: Hmac,
  { algorithm, secret, counter, digits }: Required<HOTPOptions>
): Promise<string> {
  // RFC 4226 encodes the counter as eight bytes in big-endian order.
  const message = new Uint8Array(8);
  new DataView(message.buffer).setBigUint64(0, BigInt(counter));
  const digest = await hmac(algorithm, secret.bytes, message);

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
