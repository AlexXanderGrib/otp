import { describe, expect, test, vi } from "vitest";
import {
  HmacAlgorithm,
  migratePaddedKey,
  SecretKey,
  TOTP,
  totp
} from "../index.js";
import { hmac as nodeHmac } from "../crypto-node.js";
import { hmac as webHmac } from "../crypto-web.js";
import { Buffer } from "node:buffer";

// RFC 6238 Appendix B, with the key strings from verified erratum 2866.
const keys = {
  [HmacAlgorithm.SHA1]: "12345678901234567890",
  [HmacAlgorithm.SHA256]: "12345678901234567890123456789012",
  [HmacAlgorithm.SHA512]:
    "1234567890123456789012345678901234567890123456789012345678901234"
};

const vectors = [
  { seconds: 59, sha1: "94287082", sha256: "46119246", sha512: "90693936" },
  {
    seconds: 1_111_111_109,
    sha1: "07081804",
    sha256: "68084774",
    sha512: "25091201"
  },
  {
    seconds: 1_111_111_111,
    sha1: "14050471",
    sha256: "67062674",
    sha512: "99943326"
  },
  {
    seconds: 1_234_567_890,
    sha1: "89005924",
    sha256: "91819424",
    sha512: "93441116"
  },
  {
    seconds: 2_000_000_000,
    sha1: "69279037",
    sha256: "90698825",
    sha512: "38618901"
  },
  {
    seconds: 20_000_000_000,
    sha1: "65353130",
    sha256: "77737706",
    sha512: "47863826"
  }
];

describe.each([
  { name: "Node crypto", hmac: nodeHmac },
  { name: "Web Crypto", hmac: webHmac }
])("RFC 6238 with $name", ({ hmac }) => {
  describe.each(Object.values(HmacAlgorithm))("%s", (algorithm) => {
    const secret = new SecretKey(Buffer.from(keys[algorithm], "ascii"));

    test.each(vectors)("Unix time $seconds", async ({ seconds, ...codes }) => {
      const now = new Date(seconds * 1000);
      await expect(
        totp(hmac, { secret, algorithm, digits: 8, now })
      ).resolves.toBe(codes[algorithm]);
    });
  });
});

describe("TOTP options", () => {
  const secret = new SecretKey(Buffer.from(keys.sha1, "ascii"));

  test("defaults to the current step and supports per-call clock tolerance", async () => {
    const instance = new TOTP(nodeHmac, { secret, now: new Date(60_000) });
    await expect(instance.checkCode("287082")).resolves.toBe(false);
    await expect(instance.checkCode("287082", { window: 1 })).resolves.toBe(
      true
    );
    await expect(instance.checkCode("287082")).resolves.toBe(false);
    await expect(instance.checkCode("969429", { window: 1 })).resolves.toBe(
      true
    );
    await expect(instance.checkCode("755224", { window: 1 })).resolves.toBe(
      false
    );
    await expect(instance.checkCode("755224", { window: 2 })).resolves.toBe(
      true
    );
  });

  test("respects a custom period, overrides, and exact matching within a window", async () => {
    const instance = new TOTP(nodeHmac, {
      secret,
      now: new Date(120_000),
      stepSeconds: 60,
      window: 1
    });
    await expect(instance.checkCode("359152")).resolves.toBe(true);
    await expect(instance.checkCode("287082")).resolves.toBe(true);
    await expect(instance.checkCode("287082", { window: 0 })).resolves.toBe(
      false
    );
    await expect(
      instance.checkCode("969429", { now: new Date(120_000), stepSeconds: 30 })
    ).resolves.toBe(true);
    await expect(instance.generateCode()).resolves.toBe("359152");
    expect(instance.getUri("user", "")).not.toContain("window");
  });

  test("skips steps before the Unix epoch", async () => {
    const instance = new TOTP(nodeHmac, {
      secret,
      now: new Date(0),
      window: 1
    });
    await expect(instance.checkCode("287082")).resolves.toBe(true);
  });

  test("limits the largest window to 21 candidate codes", async () => {
    const hmac = vi.fn(nodeHmac);
    const instance = new TOTP(hmac, {
      secret,
      now: new Date(600_000),
      window: 10
    });
    await expect(instance.checkCode("000000")).resolves.toBe(false);
    expect(hmac).toHaveBeenCalledTimes(21);
  });

  test.each([-1, 0.5, 11, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1])(
    "rejects an invalid verification window %s",
    async (window) => {
      const hmac = vi.fn(nodeHmac);
      const instance = new TOTP(hmac, { secret, window });
      await expect(instance.checkCode("000000")).rejects.toThrow(RangeError);
      await expect(
        new TOTP(hmac, { secret }).checkCode("000000", { window })
      ).rejects.toThrow(RangeError);
      expect(hmac).not.toHaveBeenCalled();
    }
  );

  test("the Web Crypto adapter rejects unsupported algorithms", async () => {
    const bytes = secret.bytes;
    // @ts-expect-error Exercise the adapter's JavaScript input validation.
    await expect(webHmac("unknown", bytes, bytes)).rejects.toThrow(
      "Invalid algorithm"
    );
  });

  test.each([
    { milliseconds: 59_999, code: "94287082" },
    { milliseconds: 60_000, code: "37359152" },
    { milliseconds: 2 ** 32 * 30_000, code: "55999456" }
  ])(
    "uses the complete counter at $milliseconds ms",
    async ({ milliseconds, code }) => {
      await expect(
        totp(nodeHmac, { secret, digits: 8, now: new Date(milliseconds) })
      ).resolves.toBe(code);
    }
  );

  test("preserves codes from a migrated v1 padded key", async () => {
    await expect(
      totp(nodeHmac, {
        secret: migratePaddedKey(secret, HmacAlgorithm.SHA256),
        algorithm: HmacAlgorithm.SHA256,
        digits: 8,
        now: new Date(59_000)
      })
    ).resolves.toBe("46119246");
  });

  test.each([0, -1, 0.5, Infinity, NaN])(
    "rejects an invalid time step of %s seconds",
    async (stepSeconds) => {
      const instance = new TOTP(nodeHmac, { secret, stepSeconds });
      await expect(instance.generateCode()).rejects.toThrow(RangeError);
      expect(() => instance.getUri("account", "issuer")).toThrow(RangeError);
    }
  );

  test.each([new Date(-1), new Date(NaN)])(
    "rejects invalid time %s in per-call overrides",
    async (now) => {
      const instance = new TOTP(nodeHmac, { secret });
      await expect(instance.checkCode("000000", { now })).rejects.toThrow(
        RangeError
      );
    }
  );
});
