import { describe, expect, test } from "vitest";
import {
  SecretKey,
  importKey,
  exportKey,
  generateKey,
  HmacAlgorithm,
  HmacKeyLength
} from "../index.js";
import { randomBytes } from "../crypto-node.js";
import { randomBytes as webRandomBytes } from "../crypto-web.js";
import { decode, encode } from "../base32.js";

describe(SecretKey.name, () => {
  test("exports immutable, algorithm-indexed key lengths in bytes", () => {
    expect(Object.isFrozen(HmacKeyLength)).toBe(true);
    expect(HmacKeyLength).toEqual({ sha1: 20, sha256: 32, sha512: 64 });
    for (const algorithm of Object.values(HmacAlgorithm)) {
      const bytes = HmacKeyLength[algorithm];
      expect(generateKey(randomBytes, bytes).bytes).toHaveLength(bytes);
    }
  });

  test("generates 20 bytes by default and preserves explicit lengths", () => {
    const key = generateKey(randomBytes);
    expect(key.bytes.length).toBe(20);
    expect(generateKey(randomBytes, 10).bytes).toHaveLength(10);
    expect(generateKey(webRandomBytes).bytes).toHaveLength(20);
    expect(importKey(exportKey(key)).bytes).toEqual(key.bytes);
  });

  test.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    "rejects invalid key size %s before calling the adapter",
    (size) => {
      expect(() =>
        generateKey(() => {
          throw new Error("Unexpected adapter call");
        }, size)
      ).toThrow(RangeError);
    }
  );

  test("rejects a generator returning the wrong number of bytes", () => {
    expect(() => generateKey(() => new Uint8Array(10))).toThrow(RangeError);
  });

  test("rejects an empty key", () => {
    expect(encode(new Uint8Array())).toBe("");
    expect(decode("")).toHaveLength(0);
    expect(() => importKey("")).toThrow(RangeError);
  });

  // RFC 4648 section 10. The Key URI format omits padding when exporting.
  test.each([
    ["f", "MY======"],
    ["fo", "MZXQ===="],
    ["foo", "MZXW6==="],
    ["foob", "MZXW6YQ="],
    ["fooba", "MZXW6YTB"],
    ["foobar", "MZXW6YTBOI======"]
  ])("encodes and decodes %j", (text, padded) => {
    const bytes = new TextEncoder().encode(text);
    const unpadded = padded.split("=")[0];

    expect(encode(bytes)).toBe(padded);
    expect(exportKey(new SecretKey(bytes))).toBe(unpadded);
    expect(importKey(padded).bytes).toEqual(bytes);
    expect(importKey(unpadded).bytes).toEqual(bytes);
  });

  test("imports lowercase Base32", () => {
    expect(exportKey(importKey("mzxw6==="))).toBe("MZXW6");
  });

  test.each(["M0", "M!", "M Y", "M", "MY=", "MY=====\n", "MY======A"])(
    "rejects malformed Base32 %j",
    (encoded) => {
      expect(() => importKey(encoded)).toThrow("Invalid input");
    }
  );
});
