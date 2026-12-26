import { describe, expect, test, vi } from "vitest";
import {
  HOTP,
  TOTP,
  HmacAlgorithm,
  HmacKeyLength,
  SecretKey,
  generateKey,
  getDefaultTOTPOptions,
  hotp,
  importKey,
  migratePaddedKey,
  totp
} from "../index.js";
import { hmac } from "../crypto-node.js";

const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
const now = new Date(60_000);

describe("Web Crypto defaults", () => {
  test("generates random keys with optional explicit size", () => {
    expect(generateKey().bytes).toHaveLength(20);
    expect(generateKey(32).bytes).toHaveLength(32);
    expect(() => generateKey(0)).toThrow(RangeError);
  });

  test("the functional and class APIs accept options alone", async () => {
    const event = { secret, counter: 2 };
    const time = { secret, now };
    await expect(hotp(event)).resolves.toBe("359152");
    await expect(totp(time)).resolves.toBe("359152");
    await expect(new HOTP(event).generateCode()).resolves.toBe("359152");
    await expect(new TOTP(time).generateCode()).resolves.toBe("359152");
  });
});

describe("verification", () => {
  test("HOTP looks forward only, without advancing the counter or exporting the window", async () => {
    const token = new HOTP({ secret, counter: 1, window: 2 });
    await expect(token.verify("287082")).resolves.toEqual({
      counter: 1,
      delta: 0
    });
    await expect(token.verify("969429")).resolves.toEqual({
      counter: 3,
      delta: 2
    });
    await expect(token.verify("755224")).resolves.toBeNull();
    await expect(token.checkCode("338314")).resolves.toBe(false);
    await expect(token.checkCode("969429", { window: 0 })).resolves.toBe(false);
    await expect(token.checkCode("969429")).resolves.toBe(true);
    expect(token.options.counter).toBe(1);
    expect(token.getUri("a", "b")).not.toContain("window");
  });

  test("HOTP defaults to the current counter and stops at the last safe integer", async () => {
    const adapter = vi.fn(hmac);
    const token = new HOTP(adapter, { secret, counter: 0 });
    await expect(token.verify("287082")).resolves.toBeNull();
    const counter = Number.MAX_SAFE_INTEGER;
    const code = await hotp({ secret, counter });
    await expect(token.verify(code, { counter, window: 10 })).resolves.toEqual({
      counter,
      delta: 0
    });
    expect(adapter).toHaveBeenCalledTimes(2);
  });

  test.each([-1, 0.5, 11, NaN, Infinity])(
    "rejects HOTP window %s before using the adapter",
    async (window) => {
      const adapter = vi.fn(hmac);
      await expect(
        new HOTP(adapter, { secret, counter: 0 }).verify("755224", { window })
      ).rejects.toThrow(RangeError);
      expect(adapter).not.toHaveBeenCalled();
    }
  );

  test.each([
    ["287082", -1],
    ["359152", 0],
    ["969429", 1]
  ] as const)(
    "TOTP reports the absolute step and signed offset for %s",
    async (code, delta) => {
      const adapter = vi.fn(hmac);
      const token = new TOTP(adapter, { secret, now, window: 1 });
      await expect(token.verify(code)).resolves.toEqual({
        counter: 2 + delta,
        delta
      });
      expect(adapter).toHaveBeenCalledTimes(3);
    }
  );

  test("skips negative counters and keeps the first match on collisions", async () => {
    const adapter = vi.fn(async () => new Uint8Array(20));
    const token = new TOTP(adapter, { secret, now: new Date(0), window: 2 });
    await expect(token.verify("000000")).resolves.toEqual({
      counter: 0,
      delta: 0
    });
    expect(adapter).toHaveBeenCalledTimes(3);
  });

  test("prefers the earlier of two matching steps and samples the clock once", async () => {
    const at = new Date(60_000);
    const adapter = vi.fn(async () => {
      at.setTime(120_000);
      return new Uint8Array(20);
    });
    adapter.mockResolvedValueOnce(Uint8Array.of(0, 0, 0, 1, 0));
    const token = new TOTP(adapter, { secret, now: at, window: 1 });
    await expect(token.verify("000000")).resolves.toEqual({
      counter: 1,
      delta: -1
    });
    expect(adapter).toHaveBeenCalledTimes(3);
  });

  test("checks the full window even when the first HOTP candidate matches", async () => {
    const adapter = vi.fn(hmac);
    const token = new HOTP(adapter, { secret, counter: 0, window: 10 });
    await expect(token.verify("755224")).resolves.toEqual({
      counter: 0,
      delta: 0
    });
    expect(adapter).toHaveBeenCalledTimes(11);
  });

  test("compares exact ASCII digits and retains leading zeros", async () => {
    const token = new HOTP({ secret, counter: 580, digits: 8 });
    await expect(token.verify("00591651")).resolves.toEqual({
      counter: 580,
      delta: 0
    });
    for (const code of [
      "00591652",
      "10591651",
      "00591651\n",
      "591651",
      "００591651",
      " 0591651"
    ]) {
      await expect(token.verify(code)).resolves.toBeNull();
    }
    // @ts-expect-error JavaScript callers must supply strings too.
    await expect(token.verify(591651)).resolves.toBeNull();
  });

  test("checks matches and mismatches without Node.js built-ins", async () => {
    const token = new HOTP(hmac, { secret, counter: 0 });
    const builtin = vi
      .spyOn(process, "getBuiltinModule")
      .mockReturnValue(undefined);
    try {
      await expect(token.checkCode("755224")).resolves.toBe(true);
      await expect(token.checkCode("755225")).resolves.toBe(false);
      await expect(token.checkCode("055224")).resolves.toBe(false);
    } finally {
      builtin.mockRestore();
    }
  });
});

describe("TOTP clock", () => {
  test("reports full periods at boundaries and fractional seconds between them", () => {
    const token = new TOTP({ secret, now });
    expect(token.counter()).toBe(2);
    expect(token.remaining()).toBe(30);
    expect(token.progress()).toBe(0);
    const overrides = { now: new Date(59_999), stepSeconds: 60 };
    expect(token.counter(overrides)).toBe(0);
    expect(token.remaining(overrides)).toBe(0.001);
    expect(token.progress(overrides)).toBeCloseTo(59999 / 60000, 10);
    expect(token.counter()).toBe(2);
  });

  test("uses the same custom period and date validation as generation", () => {
    const token = new TOTP({ secret, now: new Date(90_000), stepSeconds: 60 });
    expect(token.counter()).toBe(1);
    expect(token.remaining()).toBe(30);
    expect(token.progress()).toBe(0.5);
    expect(() => token.counter({ now: new Date(NaN) })).toThrow(RangeError);
    expect(() => token.progress({ stepSeconds: 0 })).toThrow(RangeError);
  });
});

describe("v1 padded key migration", () => {
  test.each(Object.values(HmacAlgorithm))(
    "repeats only short keys for %s",
    (algorithm) => {
      const original = new SecretKey(Uint8Array.of(1, 2, 3));
      const converted = migratePaddedKey(original, algorithm);
      expect(converted.bytes).toEqual(
        Uint8Array.from(
          { length: HmacKeyLength[algorithm] },
          (_, i) => 1 + (i % 3)
        )
      );
      expect(original.bytes).toEqual(Uint8Array.of(1, 2, 3));
      expect(migratePaddedKey(converted, algorithm)).toBe(converted);
    }
  );

  test("leaves long keys intact and rejects invalid migration arguments", () => {
    const long = generateKey(64);
    expect(migratePaddedKey(long)).toBe(long);
    expect(() => migratePaddedKey(new SecretKey(new Uint8Array()))).toThrow(
      RangeError
    );
    // @ts-expect-error Unsupported algorithms cannot be migrated.
    expect(() => migratePaddedKey(secret, "unknown")).toThrow(RangeError);
  });

  test("rejects legacy padding instead of silently changing a code", async () => {
    expect(getDefaultTOTPOptions()).not.toHaveProperty("pad");
    // @ts-expect-error The legacy pad option was removed.
    const token = new TOTP({ secret, pad: true });
    await expect(token.generateCode()).rejects.toThrow("migratePaddedKey");
    await expect(token.verify("000000")).rejects.toThrow("migratePaddedKey");
    expect(() => token.getUri("user", "issuer")).toThrow("migratePaddedKey");
  });
});
