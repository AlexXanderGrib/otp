import { hmac } from "./browser.js";
import type { Hmac } from "./hmac.js";

/** @internal */
export function withHmac<T>(args: [T] | [Hmac, T]): [Hmac, T] {
  return args.length === 1 ? [hmac, args[0]] : args;
}
