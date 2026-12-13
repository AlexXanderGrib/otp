import { createHmac, randomFillSync } from "crypto";
import type { Hmac } from "./hmac";
import type { RandomBytes } from "./random";

/** Computes an HMAC using Node.js crypto. */
export const hmac: Hmac = async function hmac(algorithm, key, message) {
  return createHmac(algorithm, key).update(message).digest();
};

/** Generates random bytes using Node.js crypto. */
export const randomBytes: RandomBytes = function randomBytes(size) {
  return randomFillSync(new Uint8Array(size));
};
