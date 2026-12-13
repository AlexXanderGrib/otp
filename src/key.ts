/** A shared secret represented by its raw bytes. */
export class SecretKey {
  constructor(public readonly bytes: Uint8Array) {}
}
