import type { HOTPOptions } from "./hotp.options.js";
import type { TOTPOptions } from "./totp.options.js";
import { exportKey, importKey } from "./key.actions.js";
import {
  isHmacAlgorithm,
  resolveHOTPOptions,
  resolveTOTPOptions
} from "./options.js";

/** @inline */
type CommonOptions = {
  issuer: string;
  name: string;
};

/**
 * An account name and issuer together with either `type: "hotp"` and
 * {@link HOTPOptions}, or `type: "totp"` and {@link TOTPOptions}.
 * Use an empty issuer for a label that only contains the account name.
 */
export type UriOptions =
  | ({ type: "hotp" } & CommonOptions & HOTPOptions)
  | ({ type: "totp" } & CommonOptions & TOTPOptions);

function warnAboutColons(name: string, issuer: string): void {
  if (name.includes(":") || issuer.includes(":")) {
    console.warn(
      "OTP account names and issuers containing colons may be misread by authenticator apps."
    );
  }
}

/**
 * Builds an otpauth URI with the same effective key used for code generation.
 * Warns when a colon in the account name or issuer makes the label ambiguous.
 * @throws `RangeError` if the type or algorithm is unsupported, the secret is
 * empty, digits is outside the integers 1–10, the HOTP counter is not a
 * non-negative safe integer, or the TOTP period is not a positive safe integer.
 * @throws `URIError` if the issuer or account contains an unpaired surrogate.
 */
export function getKeyUri(options: UriOptions): string {
  if (options.type !== "hotp" && options.type !== "totp") {
    throw new RangeError("Unsupported OTP type");
  }

  const merged =
    options.type === "hotp"
      ? { ...resolveHOTPOptions(options), type: options.type }
      : { ...resolveTOTPOptions(options), type: options.type };
  const { name, issuer = "" } = options;
  warnAboutColons(name, issuer);
  const account = encodeURIComponent(name);
  const title = issuer ? `${encodeURIComponent(issuer)}:${account}` : account;
  const url = new URL(`otpauth://${options.type}/${title}`);
  url.searchParams.set("secret", exportKey(merged.secret));

  // An explicit empty issuer distinguishes a colon in a bare name from an encoded separator.
  if (issuer || name.includes(":")) {
    url.searchParams.set("issuer", issuer);
  }

  if (merged.type === "hotp") {
    url.searchParams.set("counter", merged.counter.toString());
  } else {
    url.searchParams.set("period", merged.stepSeconds.toString());
  }

  url.searchParams.set("algorithm", merged.algorithm.toUpperCase());
  url.searchParams.set("digits", merged.digits.toString());

  // The Key URI format uses RFC 3986 query encoding.
  url.search = url.search.replace(/[*+]/g, (character) =>
    character === "+" ? "%20" : "%2A"
  );
  return url.toString();
}

function parseLabel(url: URL): CommonOptions {
  const label = url.pathname.slice(1);
  if (!label || label.includes("/")) {
    throw new TypeError("Invalid account label");
  }
  const declaredIssuer = url.searchParams.get("issuer");
  // Prefer the literal separator emitted by getKeyUri. Other apps may encode it.
  const separator =
    /:/.exec(label) ?? (declaredIssuer === "" ? null : /%3a/i.exec(label));
  const prefix = separator
    ? decodeURIComponent(label.slice(0, separator.index))
    : "";
  const account = separator
    ? label.slice(separator.index + separator[0].length)
    : label;
  const name = decodeURIComponent(account).trimStart();
  const issuer = declaredIssuer ?? prefix;
  if (!name || (separator && (!prefix || prefix !== issuer))) {
    throw new TypeError("Invalid account name or inconsistent issuer");
  }
  warnAboutColons(name, issuer);
  return { name, issuer };
}

function readInteger(params: URLSearchParams, name: string): number {
  const value = params.get(name);
  if (value === null || !/^\d+$/.test(value)) {
    throw new RangeError(`Expected an unsigned integer for ${name}`);
  }
  return Number(value);
}

/**
 * Parses an otpauth enrollment URI into options for {@link HOTP} or {@link TOTP}.
 * Returns an empty issuer when both the label prefix and issuer parameter are absent.
 * Warns when the decoded account name or issuer contains a colon.
 * The default algorithm is SHA-1, with six digits and a 30-second TOTP period.
 * @throws `TypeError` for invalid URLs, labels, issuers, duplicate fields or missing secrets.
 * @throws `URIError` for invalid percent encoding in the account label.
 * @throws `RangeError` for invalid algorithms, digits, counters or periods, or a missing HOTP counter.
 * @throws `Error` for malformed Base32 secrets.
 */
export function parseKeyUri(uri: string | URL): UriOptions {
  let url: URL;
  try {
    url = new URL(uri.toString());
  } catch {
    throw new TypeError("Invalid otpauth URL");
  }
  const type = url.hostname.toLowerCase();
  if (
    url.protocol !== "otpauth:" ||
    (type !== "hotp" && type !== "totp") ||
    url.username ||
    url.password ||
    url.port ||
    url.hash
  ) {
    throw new TypeError("Expected an otpauth HOTP or TOTP URL");
  }

  const params = url.searchParams;
  for (const field of [
    "issuer",
    "secret",
    "algorithm",
    "digits",
    "period",
    "counter"
  ]) {
    if (params.getAll(field).length > 1) {
      throw new TypeError(`Duplicate ${field} parameter`);
    }
  }

  const encoded = params.get("secret");
  if (!encoded) throw new TypeError("Missing secret");
  const account = parseLabel(url);
  const options: TOTPOptions = { secret: importKey(encoded) };
  const algorithmName = params.get("algorithm")?.toLowerCase();
  if (algorithmName !== undefined) {
    if (!isHmacAlgorithm(algorithmName)) {
      throw new RangeError("Unsupported HMAC algorithm");
    }
    options.algorithm = algorithmName;
  }
  if (params.has("digits")) options.digits = readInteger(params, "digits");

  if (type === "hotp") {
    if (params.has("period")) throw new TypeError("HOTP does not use a period");
    const counter = readInteger(params, "counter");
    const { secret, algorithm, digits } = resolveHOTPOptions({
      ...options,
      counter
    });
    return { type, ...account, secret, algorithm, digits, counter };
  }

  if (params.has("counter")) throw new TypeError("TOTP does not use a counter");
  if (params.has("period")) options.stepSeconds = readInteger(params, "period");
  const { secret, algorithm, digits, stepSeconds } =
    resolveTOTPOptions(options);
  return { type, ...account, secret, algorithm, digits, stepSeconds };
}
