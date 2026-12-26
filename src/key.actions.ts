import { encode, decode } from "./base32";
import type { RandomBytes } from "./crypto/random";
import { SecretKey } from "./key";

/** Generates a secret using the supplied random byte generator. Defaults to 10 bytes. */
export function generateKey(random: RandomBytes, size = 10): SecretKey {
  return new SecretKey(random(size));
}

/** Imports a Base32 secret. */
export function importKey(base32text: string): SecretKey {
  return new SecretKey(decode(base32text));
}

/** Exports a secret as unpadded Base32. */
export function exportKey(key: SecretKey): string {
  return encode(key.bytes, { pad: false });
}
