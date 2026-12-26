import { withHmac } from "./crypto/adapter.js";
import type { Hmac } from "./crypto/hmac.js";
import { hotp } from "./hotp.js";
import type { HOTPOptions } from "./hotp.options.js";
import { resolveHOTPOptions, validateCounter } from "./options.js";
import { getKeyUri } from "./uri.js";
import { verifyCode, type VerificationResult } from "./verify.js";

/** Generates and checks HOTP codes using a shared set of options. */
export class HOTP {
  private readonly _hmac: Hmac;
  public options: HOTPOptions;

  /** Uses the built-in Web Crypto adapter. */
  constructor(options: HOTPOptions);
  /** Uses a custom HMAC adapter. */
  constructor(hmac: Hmac, options: HOTPOptions);
  constructor(...args: [HOTPOptions] | [Hmac, HOTPOptions]) {
    [this._hmac, this.options] = withHmac(args);
  }

  /**
   * Creates an enrollment URI for this account.
   * Warns when the account name or issuer contains a colon.
   * @throws `RangeError` if the counter, secret, algorithm or digit count is invalid.
   * @throws `URIError` if the issuer or account contains an unpaired surrogate.
   */
  getUri(name: string, issuer: string): string {
    return getKeyUri({ ...this.options, type: "hotp", name, issuer });
  }

  /**
   * Checks the requested counter and up to 10 subsequent counters.
   * The stored counter never advances automatically.
   * Returns the matched counter and offset, or null on a mismatch.
   * @throws `RangeError` for invalid options or a window outside the integers 0–10.
   */
  async verify(
    code: string,
    overrides?: Partial<HOTPOptions>
  ): Promise<VerificationResult | null> {
    const current = resolveHOTPOptions({ ...this.options, ...overrides });
    return verifyCode(this._hmac, code, current, "forward");
  }

  /** Returns whether the code matches within the same window as {@link HOTP.verify}. */
  async checkCode(
    code: string,
    overrides?: Partial<HOTPOptions>
  ): Promise<boolean> {
    return (await this.verify(code, overrides)) !== null;
  }

  /**
   * Generates a code using the configured options and any per-call overrides.
   * @throws `RangeError` if the counter, secret, algorithm or digit count is invalid.
   */
  async generateCode(overrides: Partial<HOTPOptions> = {}): Promise<string> {
    return await hotp(this._hmac, { ...this.options, ...overrides });
  }

  /**
   * Advances the counter and returns its new value.
   * @throws `RangeError` if the current or next counter is outside the non-negative safe integers.
   */
  increment(): number {
    validateCounter(this.options.counter);
    validateCounter(this.options.counter + 1);
    return ++this.options.counter;
  }
}
