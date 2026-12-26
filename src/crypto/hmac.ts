/** Hash algorithms supported by the built-in adapters. */
export const HmacAlgorithm = Object.freeze({
  SHA1: "sha1",
  SHA256: "sha256",
  SHA512: "sha512"
});

/** Lowercase algorithm identifier passed to the HMAC adapter. */
export type HmacAlgorithm = (typeof HmacAlgorithm)[keyof typeof HmacAlgorithm];

/** Computes the raw HMAC digest of a message using the supplied key. */
export type Hmac = (
  algorithm: HmacAlgorithm,
  key: Uint8Array,
  message: Uint8Array
) => Promise<Uint8Array>;
