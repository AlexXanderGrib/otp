import type { Hmac } from "./crypto/hmac.js";
import { generateCode } from "./hotp.js";
import { getTimeStepOptions, totp } from "./totp.js";
import type { TOTPOptions } from "./totp.options.js";
import { getKeyUri } from "./uri.js";

const maxWindow = 10;

/** Generates and checks TOTP codes using a shared set of options. */
export class TOTP {
  /** Stores the crypto adapter and options for subsequent calls. */
  constructor(
    private readonly _hmac: Hmac,
    public options: TOTPOptions
  ) {}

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
   * Checks the current time step and up to `window` earlier and later steps.
   * The default window is zero. Overrides apply to this check only.
   * @throws `RangeError` if the window is outside the integers 0–10.
   * @throws `RangeError` if the date, period, secret, algorithm or digit count is invalid.
   */
  async checkCode(
    code: string,
    overrides?: Partial<TOTPOptions>
  ): Promise<boolean> {
    const options = { ...this.options, ...overrides };
    const { window = 0 } = options;
    if (!Number.isInteger(window) || window < 0 || window > maxWindow) {
      throw new RangeError(`window must be an integer from 0 to ${maxWindow}`);
    }
    if (window === 0) return code === (await this.generateCode(overrides));

    // Capture one instant even if the HMAC adapter spans a step boundary.
    const current = getTimeStepOptions(options);
    if (code === (await generateCode(this._hmac, current))) return true;

    for (let distance = 1; distance <= window; distance++) {
      for (const counter of [
        current.counter - distance,
        current.counter + distance
      ]) {
        if (counter < 0) continue;
        const candidate = await generateCode(this._hmac, {
          ...current,
          counter
        });
        if (code === candidate) return true;
      }
    }
    return false;
  }

  /**
   * Generates a code using the configured options and any per-call overrides.
   * @throws `RangeError` if the date, period, secret, algorithm or digit count is invalid.
   */
  async generateCode(overrides: Partial<TOTPOptions> = {}): Promise<string> {
    return await totp(this._hmac, { ...this.options, ...overrides });
  }
}
