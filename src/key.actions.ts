import { encode, decode } from "./base32.js";
import { HmacKeyLength } from "./crypto/hmac.js";
import type { RandomBytes } from "./crypto/random.js";
import { SecretKey } from "./key.js";

/**
 * Generates a secret using the supplied random byte generator.
 * @param size - Number of bytes to generate. Defaults to 20 (160 bits).
 * @throws `RangeError` if size is not a positive safe integer or the
 * generator returns a different number of bytes.
 */
export function generateKey(
  random: RandomBytes,
  size: number = HmacKeyLength.sha1
): SecretKey {
  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new RangeError("size must be a positive safe integer");
  }

  const bytes = random(size);
  if (bytes.length !== size) {
    throw new RangeError("The random byte generator returned the wrong length");
  }

  return new SecretKey(bytes);
}

/**
 * Imports a Base32 secret, with or without trailing padding.
 * @throws `Error` if the input contains invalid Base32 characters, length or padding.
 * @throws `RangeError` if the secret is empty.
 */
export function importKey(base32text: string): SecretKey {
  if (!base32text.length) {
    throw new RangeError("The secret must contain at least one byte");
  }
  return new SecretKey(decode(base32text));
}

/** Exports a secret as unpadded Base32. */
export function exportKey(key: SecretKey): string {
  return encode(key.bytes, { pad: false });
}
