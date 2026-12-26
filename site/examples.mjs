import pkg from "../package.json" with { type: "json" };
import v13 from "otp-io-13/package.json" with { type: "json" };
import v12 from "otp-io-12/package.json" with { type: "json" };

// Each alias pins the actual npm package used for compilation and Run.
export const versions = [
  { version: pkg.version, name: "otp-io" },
  { version: v13.version, name: "otp-io-13" },
  { version: v12.version, name: "otp-io-12" }
];

export function exampleFor(code, { version, name }) {
  if (code === "npm install otp-io") return code + "@" + version;
  if (name === "otp-io") return code;
  const legacy = code
    .replace(
      'from "otp-io";',
      'from "otp-io";\nimport { hmac } from "otp-io/crypto";'
    )
    .replace(/new (TOTP|HOTP)\(/, "new $1(hmac, ");
  return name === "otp-io-13"
    ? legacy.replace("digits: 8", "digits: 8, window: 0")
    : legacy;
}
