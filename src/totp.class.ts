import { withHmac } from "./crypto/adapter.js";
import type { Hmac } from "./crypto/hmac.js";
import { resolveTOTPOptions } from "./options.js";
import { clock, getTimeStepOptions, totp } from "./totp.js";
import type { TOTPOptions } from "./totp.options.js";
import { getKeyUri } from "./uri.js";
import { verifyCode, type VerificationResult } from "./verify.js";

/** Generates and checks TOTP codes using a shared set of options. */
export class TOTP {
  private readonly _hmac: Hmac;
  public options: TOTPOptions;

  /** Uses the built-in Web Crypto adapter. */
  constructor(options: TOTPOptions);
  /** Uses a custom HMAC adapter. */
  constructor(hmac: Hmac, options: TOTPOptions);
  constructor(...args: [TOTPOptions] | [Hmac, TOTPOptions]) {
    [this._hmac, this.options] = withHmac(args);
  }

  /**
   * Creates an enrollment URI for this account.
   * Warns when the account name or issuer contains a colon.
   * @throws `RangeError` if the period, secret, algorithm or digit count is invalid.
   * @throws `URIError` if the issuer or account contains an unpaired surrogate.
   */
  getUri(name: string, issuer: string): string {
    return getKeyUri({ ...this.options, type: "totp", name, issuer });
  }

  /**
   * Checks the current time step and up to 10 steps on either side.
   * The closest match wins, preferring the earlier step on ties.
   * Returns the matched counter and offset, or null on a mismatch.
   * @throws `RangeError` for invalid options or a window outside the integers 0–10.
   */
  async verify(
    code: string,
    overrides?: Partial<TOTPOptions>
  ): Promise<VerificationResult | null> {
    const current = getTimeStepOptions({ ...this.options, ...overrides });
    return verifyCode(this._hmac, code, current, "both");
  }

  /** Returns whether the code matches within the same window as {@link TOTP.verify}. */
  async checkCode(
    code: string,
    overrides?: Partial<TOTPOptions>
  ): Promise<boolean> {
    return (await this.verify(code, overrides)) !== null;
  }

  /**
   * Generates a code using the configured options and any per-call overrides.
   * @throws `RangeError` if the date, period, secret, algorithm or digit count is invalid.
   */
  async generateCode(overrides: Partial<TOTPOptions> = {}): Promise<string> {
    return await totp(this._hmac, { ...this.options, ...overrides });
  }

  private readClock(overrides?: Partial<TOTPOptions>) {
    return clock(resolveTOTPOptions({ ...this.options, ...overrides }));
  }

  /** Absolute time step since the Unix epoch. */
  counter(overrides?: Partial<TOTPOptions>): number {
    return this.readClock(overrides).counter;
  }

  /** Seconds until the next step, including fractional seconds. A new step starts with a full period left. */
  remaining(overrides?: Partial<TOTPOptions>): number {
    return this.readClock(overrides).remaining;
  }

  /** Fraction of the current step elapsed, from 0 inclusive to 1 exclusive. */
  progress(overrides?: Partial<TOTPOptions>): number {
    return this.readClock(overrides).progress;
  }
}
