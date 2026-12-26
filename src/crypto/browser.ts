import { type Hmac, HmacAlgorithm } from "./hmac.js";
import type { RandomBytes } from "./random.js";

const algorithmMap = new Map<HmacAlgorithm, string>([
  [HmacAlgorithm.SHA1, "SHA-1"],
  [HmacAlgorithm.SHA256, "SHA-256"],
  [HmacAlgorithm.SHA512, "SHA-512"]
]);

/**
 * Computes an HMAC using Web Crypto.
 * @throws `Error` if the hash algorithm is unsupported.
 * @throws `DOMException` if Web Crypto cannot import the key or sign the message.
 */
export const hmac: Hmac = async function hmac(algorithm, key, message) {
  const name = algorithmMap.get(algorithm);

  if (!name) {
    throw new Error(`Invalid algorithm: "${algorithm}"`);
  }

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(key),
    { name: "HMAC", hash: { name } },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    new Uint8Array(message)
  );
  return new Uint8Array(signature);
};

/**
 * Generates random bytes using Web Crypto.
 * @throws `DOMException` if the request exceeds the 65,536 byte Web Crypto limit.
 */
export const randomBytes: RandomBytes = function randomBytes(size) {
  const buffer = new Uint8Array(size);

  return crypto.getRandomValues(buffer);
};
