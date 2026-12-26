import { encode, decode } from "./base32.js";
import { randomBytes } from "./crypto/browser.js";
import { HmacAlgorithm, HmacKeyLength } from "./crypto/hmac.js";
import type { RandomBytes } from "./crypto/random.js";
import { isHmacAlgorithm } from "./options.js";
import { SecretKey } from "./key.js";

/**
 * Generates a secret using Web Crypto.
 * @param size - Number of bytes to generate. Defaults to 20 (160 bits).
 * @throws `RangeError` if size is not a positive safe integer.
 * @throws `DOMException` if size exceeds the Web Crypto limit of 65,536 bytes.
 */
export function generateKey(size?: number): SecretKey;
/**
 * Generates a secret using a custom random byte generator. Defaults to 20 bytes.
 * @throws `RangeError` if size is not a positive safe integer or the
 * generator returns a different number of bytes.
 */
export function generateKey(random: RandomBytes, size?: number): SecretKey;
export function generateKey(
  random: RandomBytes | number = randomBytes,
  size: number = HmacKeyLength.sha1
): SecretKey {
  if (typeof random === "number") {
    size = random;
    random = randomBytes;
  }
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

/**
 * Converts a v1 TOTP secret that used `pad: true` to its effective key.
 * Pass the original algorithm (SHA-1 by default). Keys already at or above
 * the required size are returned unchanged. Repetition adds no entropy.
 * @throws `RangeError` for an empty key or unsupported algorithm.
 */
export function migratePaddedKey(
  secret: SecretKey,
  algorithm: HmacAlgorithm = HmacAlgorithm.SHA1
): SecretKey {
  if (!secret.bytes.length) {
    throw new RangeError("The secret must contain at least one byte");
  }
  if (!isHmacAlgorithm(algorithm)) {
    throw new RangeError("Unsupported HMAC algorithm");
  }
  const length = HmacKeyLength[algorithm];
  const { bytes } = secret;
  if (bytes.length >= length) return secret;
  const padded = new Uint8Array(length);
  for (let index = 0; index < length; index++) {
    padded[index] = bytes[index % bytes.length];
  }
  return new SecretKey(padded);
}
