import { afterEach, describe, expect, test, vi } from "vitest";
import {
  getKeyUri,
  HmacAlgorithm,
  HOTP,
  importKey,
  migratePaddedKey,
  parseKeyUri,
  SecretKey,
  TOTP,
  totp
} from "../index.js";
import { hmac } from "../crypto-node.js";

describe("parseKeyUri", () => {
  const secret = importKey("JBSWY3DPEHPK3PXP");
  const defaults = { algorithm: "sha1", digits: 6, secret };

  afterEach(() => vi.restoreAllMocks());

  test("imports a Google Authenticator label and applies TOTP defaults", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const url = new URL(
      "otpauth://totp/ACME%20Co%3A%20alice%40example.com?secret=jbswy3dpehpk3pxp"
    );
    expect(parseKeyUri(url)).toEqual({
      ...defaults,
      type: "totp",
      issuer: "ACME Co",
      name: "alice@example.com",
      stepSeconds: 30
    });
    expect(warn).not.toHaveBeenCalled();
  });

  test.each([
    { name: "team:alice", issuer: "" },
    { name: "team:alice", issuer: "Example" },
    { name: "alice", issuer: "Example:Ops" },
    { name: "team:alice", issuer: "Example:Ops" }
  ])("warns and preserves colons in $issuer / $name", (label) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const uri = getKeyUri({ type: "totp", secret, ...label });
    expect(warn).toHaveBeenCalledOnce();
    expect(parseKeyUri(uri)).toMatchObject(label);
    expect(warn).toHaveBeenCalledTimes(2);
    for (const args of warn.mock.calls) {
      expect(args).toEqual([
        "OTP account names and issuers containing colons may be misread by authenticator apps."
      ]);
    }
  });

  test("treats the first literal colon as the separator and warns on additional colons", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(parseKeyUri("otpauth://totp/a:b:c?secret=MY")).toMatchObject({
      issuer: "a",
      name: "b:c"
    });
    expect(warn).toHaveBeenCalledOnce();
  });

  test("accepts an omitted issuer from JavaScript without adding a query field", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // @ts-expect-error JavaScript callers may omit the issuer.
    const uri = getKeyUri({ type: "totp", secret, name: "alice" });
    expect(new URL(uri).searchParams.has("issuer")).toBe(false);
    expect(parseKeyUri(uri)).toMatchObject({ name: "alice", issuer: "" });
    expect(warn).not.toHaveBeenCalled();
  });

  test("imports an account without a label prefix, preserving a zero HOTP counter", () => {
    const uri = "otpauth://hotp/alice?counter=0&secret=JBSWY3DPEHPK3PXP";
    expect(parseKeyUri(uri)).toEqual({
      ...defaults,
      type: "hotp",
      name: "alice",
      issuer: "",
      counter: 0
    });
    expect(parseKeyUri(uri + "&issuer=A%2BB")).toMatchObject({ issuer: "A+B" });
  });

  test.each([
    { type: "hotp" as const, counter: Number.MAX_SAFE_INTEGER },
    { type: "totp" as const, stepSeconds: 60 }
  ])(
    "round-trips $type parameters, Unicode, and reserved characters",
    (method) => {
      const options = {
        ...method,
        name: "Zoë+ops/a?b#c",
        issuer: "A & Б",
        secret,
        algorithm: HmacAlgorithm.SHA512,
        digits: 8
      };
      const uri = getKeyUri(options);
      const parsed = parseKeyUri(uri);
      expect(parsed).toEqual(options);
      expect(getKeyUri(parsed)).toBe(uri);
      const instance =
        parsed.type === "hotp"
          ? new HOTP(hmac, parsed)
          : new TOTP(hmac, parsed);
      expect(parseKeyUri(instance.getUri("renamed", "Other"))).toMatchObject({
        name: "renamed",
        issuer: "Other",
        type: parsed.type
      });
    }
  );

  test.each([
    "invalid",
    "https://totp/user?secret=MY",
    "otpauth://other/user?secret=MY",
    "otpauth://user@totp/user?secret=MY",
    "otpauth://totp:80/user?secret=MY",
    "otpauth://totp/user?secret=MY#fragment",
    "otpauth://totp/?secret=MY",
    "otpauth://totp/a/b?secret=MY",
    "otpauth://totp/Example:?secret=MY",
    "otpauth://totp/%ZZ?secret=MY",
    "otpauth://totp/Example:user?secret=MY&issuer=Other",
    "otpauth://totp/user",
    "otpauth://totp/user?secret=M0",
    "otpauth://totp/user?secret=MY&secret=MY",
    "otpauth://totp/user?secret=MY&algorithm=unknown",
    "otpauth://totp/user?secret=MY&digits=6.5",
    "otpauth://totp/user?secret=MY&digits=0",
    "otpauth://totp/user?secret=MY&period=",
    "otpauth://totp/user?secret=MY&period=0",
    "otpauth://totp/user?secret=MY&counter=0",
    "otpauth://hotp/user?secret=MY",
    "otpauth://hotp/user?secret=MY&counter=0&period=30",
    "otpauth://hotp/user?secret=MY&counter=-1",
    "otpauth://hotp/user?secret=MY&counter=9007199254740992"
  ])("rejects malformed enrollment %s", (uri) => {
    expect(() => parseKeyUri(uri)).toThrow();
  });
});

describe("URI generator", () => {
  test("rejects unsupported URI types from JavaScript callers", () => {
    const secret = importKey("JBSWY3DPEHPK3PXP");
    const options = { name: "user", issuer: "Example", secret };
    // @ts-expect-error The public type rejects unsupported methods at compile time.
    expect(() => getKeyUri({ ...options, type: "unknown" })).toThrow(
      RangeError
    );
  });

  test.each(Object.values(HmacAlgorithm))(
    "provisions the migrated key for %s",
    async (algorithm) => {
      const secret = importKey("JBSWY3DPEHPK3PXP");
      const now = new Date(59_000);
      const instance = new TOTP(hmac, {
        secret: migratePaddedKey(secret, algorithm),
        algorithm,
        now
      });
      const url = new URL(instance.getUri("user", "A+B * Co"));
      expect(url.search).toContain("issuer=A%2BB%20%2A%20Co");
      const enrolled = importKey(url.searchParams.get("secret")!);
      const code = await totp(hmac, { secret: enrolled, algorithm, now });
      await expect(instance.generateCode()).resolves.toBe(code);
      expect(secret.bytes).toHaveLength(10);
    }
  );

  test("preserves long secrets and keeps the selected method's parameters", () => {
    const secret = importKey("HXDMVJECJJWSRB3HWIZR4IFUGFTMXBOZ");
    const options = {
      secret: migratePaddedKey(secret),
      stepSeconds: 60,
      counter: 4
    };
    const url = new URL(new TOTP(hmac, options).getUri("account", ""));
    expect(url.searchParams.get("secret")).toBe(
      "HXDMVJECJJWSRB3HWIZR4IFUGFTMXBOZ"
    );
    expect(url.searchParams.get("period")).toBe("60");
    expect(url.searchParams.has("counter")).toBe(false);
  });

  test.each([
    { secret: new SecretKey(new Uint8Array()) },
    { algorithm: "unknown" as HmacAlgorithm },
    { digits: 0 },
    { digits: 11 },
    { digits: NaN },
    { digits: 6.5 }
  ])("rejects invalid options %j in codes and URIs", async (overrides) => {
    const options = { secret: importKey("JBSWY3DPEHPK3PXP"), ...overrides };
    const hotp = new HOTP(hmac, { ...options, counter: 0 });
    const totp = new TOTP(hmac, options);
    for (const instance of [hotp, totp]) {
      expect(() => instance.getUri("account", "")).toThrow(RangeError);
      await expect(instance.generateCode()).rejects.toThrow(RangeError);
    }
  });

  test("TOTP with the documented Key URI example", () => {
    const name = "john.doe@email.com";
    const issuer = "ACME Co";
    const base32Secret = "HXDMVJECJJWSRB3HWIZR4IFUGFTMXBOZ";
    const secret = importKey(base32Secret);
    const totp = new TOTP(hmac, {
      secret,
      algorithm: HmacAlgorithm.SHA1
    });

    const uri = getKeyUri({
      secret,
      type: "totp",
      name,
      issuer,
      algorithm: HmacAlgorithm.SHA1
    });

    expect(totp.getUri(name, issuer)).toBe(uri);
    const url = new URL(uri);
    expect(url.protocol).toBe("otpauth:");
    expect(url.hostname).toBe("totp");
    expect(decodeURIComponent(url.pathname)).toBe(`/${issuer}:${name}`);
    expect(url.search).toContain("issuer=ACME%20Co");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      issuer,
      period: "30",
      digits: "6",
      algorithm: "SHA1",
      secret: base32Secret
    });
  });

  test("HOTP includes the initial counter and an unpadded secret", () => {
    const name = "Account";
    const issuer = "";
    const secret = importKey("MZXW6===");
    const hotp = new HOTP(hmac, { secret, counter: 11, digits: 8 });

    const uri = getKeyUri({
      ...hotp.options,
      type: "hotp",
      name,
      issuer
    });

    expect(uri).toBe(hotp.getUri(name, issuer));
    const url = new URL(uri);
    expect(url.protocol).toBe("otpauth:");
    expect(url.hostname).toBe("hotp");
    expect(url.pathname).toBe("/Account");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      counter: "11",
      digits: "8",
      algorithm: "SHA1",
      secret: "MZXW6"
    });
  });
});
