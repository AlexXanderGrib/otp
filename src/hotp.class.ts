import type { Hmac } from "./crypto/hmac";
import { hotp } from "./hotp";
import type { HOTPOptions } from "./hotp.options";
import { getKeyUri } from "./uri";

/** Generates and checks HOTP codes with a shared set of options. */
export class HOTP {
  /** Stores the crypto adapter and options for subsequent calls. */
  constructor(
    private readonly _hmac: Hmac,
    public options: HOTPOptions
  ) {}

  /** Creates an enrollment URI for this account. */
  getUri(name: string, issuer: string): string {
    return getKeyUri({ type: "hotp", name, issuer, ...this.options });
  }

  /** Checks a code using the configured options and any per-call overrides. */
  async checkCode(
    code: string,
    overrides?: Partial<HOTPOptions>
  ): Promise<boolean> {
    return code === (await this.generateCode(overrides));
  }

  /** Generates a code using the configured options and any per-call overrides. */
  async generateCode(overrides: Partial<HOTPOptions> = {}): Promise<string> {
    return await hotp(this._hmac, { ...this.options, ...overrides });
  }

  /** Advances the counter and returns its new value. */
  increment(): number {
    return ++this.options.counter;
  }
}
