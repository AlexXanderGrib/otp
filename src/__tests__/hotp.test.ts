import { describe, expect, test, vi } from "vitest";
import { HmacAlgorithm, SecretKey, HOTP, hotp as generateHOTP } from "../index";
import { hmac } from "../crypto-node";
import { Buffer } from "buffer";

describe("HOTP/Reference", () => {
  // https://www.ietf.org/rfc/rfc4226.txt
  const secret = new SecretKey(Buffer.from("12345678901234567890", "ascii"));
  const hotp = new HOTP(hmac, {
    secret,
    algorithm: HmacAlgorithm.SHA1,
    digits: 6,
    counter: 0
  });

  function reference(counter: number, code: string) {
    test(`Counter: ${counter}`, async () => {
      const isValid = await hotp.checkCode(code, { counter });

      expect(isValid).toBeTruthy();
    });
  }

  const codes = [
    "755224",
    "287082",
    "359152",
    "969429",
    "338314",
    "254676",
    "287922",
    "162583",
    "399871",
    "520489"
  ];

  for (const [index, code] of codes.entries()) {
    reference(index, code);
  }

  test("Increment", () => {
    expect(hotp.options.counter).toBe(0);
    expect(hotp.increment()).toBe(1);
    expect(hotp.options.counter).toBe(1);
  });

  test("the last safe counter works and cannot overflow", async () => {
    const last = new HOTP(hmac, { secret, counter: Number.MAX_SAFE_INTEGER });
    const expected = await last.generateCode();
    expect(expected).toMatch(/^\d{6}$/);
    try {
      vi.stubGlobal("BigInt", undefined);
      await expect(last.generateCode()).resolves.toBe(expected);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(() => last.increment()).toThrow(RangeError);
    expect(last.options.counter).toBe(Number.MAX_SAFE_INTEGER);
  });

  test.each([-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    "rejects counter %s on every path",
    async (counter) => {
      const instance = new HOTP(hmac, { secret, counter });
      await expect(instance.generateCode()).rejects.toThrow(RangeError);
      expect(() => instance.getUri("name", "")).toThrow(RangeError);
      expect(() => instance.increment()).toThrow(RangeError);
      expect(instance.options.counter).toBe(counter);
    }
  );

  test("keeps custom widths and rejects an incorrect code", async () => {
    const instance = new HOTP(hmac, { secret, counter: 0, digits: 7 });
    await expect(instance.generateCode()).resolves.toBe("4755224");
    await expect(instance.checkCode("0000000")).resolves.toBe(false);
  });

  test("Formats the result as exactly eight digits", async () => {
    await expect(
      generateHOTP(hmac, { secret, counter: 580, digits: 8 })
    ).resolves.toBe("00591651");
  });

  test("Truncates within the HMAC digest view", async () => {
    const hmacWithOffset: typeof hmac = async (algorithm, key, message) => {
      const digest = await hmac(algorithm, key, message);
      const buffer = new Uint8Array(digest.length + 8);
      buffer.set(digest, 4);
      return buffer.subarray(4, 4 + digest.length);
    };

    await expect(
      generateHOTP(hmacWithOffset, { secret, counter: 1 })
    ).resolves.toBe("287082");
  });
});
