import type { Hmac } from "./crypto/hmac";
import { totp } from "./totp";
import type { TOTPOptions } from "./totp.options";
import { getKeyUri } from "./uri";

/** Generates and checks TOTP codes with a shared set of options. */
export class TOTP {
  /** Stores the crypto adapter and options for subsequent calls. */
  constructor(
    private readonly _hmac: Hmac,
    public options: TOTPOptions
  ) {}

  /** Creates an enrollment URI for this account. */
  getUri(name: string, issuer: string): string {
    return getKeyUri({ type: "totp", name, issuer, ...this.options });
  }

  /** Checks a code using the configured options and any per-call overrides. */
  async checkCode(
    code: string,
    overrides?: Partial<TOTPOptions>
  ): Promise<boolean> {
    return code === (await this.generateCode(overrides));
  }

  /** Generates a code using the configured options and any per-call overrides. */
  async generateCode(overrides: Partial<TOTPOptions> = {}): Promise<string> {
    return await totp(this._hmac, { ...this.options, ...overrides });
  }
}
