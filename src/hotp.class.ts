import type { Hmac } from "./crypto/hmac.js";
import { hotp } from "./hotp.js";
import type { HOTPOptions } from "./hotp.options.js";
import { validateCounter } from "./options.js";
import { getKeyUri } from "./uri.js";

/** Generates and checks HOTP codes using a shared set of options. */
export class HOTP {
  /** Stores the crypto adapter and options for subsequent calls. */
  constructor(
    private readonly _hmac: Hmac,
    public options: HOTPOptions
  ) {}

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
   * Checks a code using the configured options and any per-call overrides.
   * @throws `RangeError` if the counter, secret, algorithm or digit count is invalid.
   */
  async checkCode(
    code: string,
    overrides?: Partial<HOTPOptions>
  ): Promise<boolean> {
    return code === (await this.generateCode(overrides));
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
