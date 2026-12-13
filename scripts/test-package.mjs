import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

const [tarball, ...extraArgs] = process.argv.slice(2);

if (!tarball || extraArgs.length > 0) {
  throw new Error("Usage: npm run test:package -- path/to/otp-io.tgz");
}

const consumer = `
import { HmacAlgorithm, HmacKeyLength, TOTP, getKeyUri, importKey, parseKeyUri, totp, type Hmac } from "otp-io";
import { hmac } from "otp-io/crypto";
import { hmac as nodeHmac } from "otp-io/crypto-node";
import { hmac as webHmac } from "otp-io/crypto-web";
import { hmac as browserHmac } from "otp-io/crypto-browser";

async function check() {
  if (hmac !== nodeHmac || browserHmac !== webHmac) {
    throw new Error("Unexpected crypto adapter resolution");
  }

  const secret = importKey("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  const options = { secret, algorithm: HmacAlgorithm.SHA1, digits: 8, now: new Date(59000) };
  const uri = getKeyUri({ type: "totp", issuer: "Example", name: "test", ...options });
  const parsed = parseKeyUri(uri);
  if (parsed.type !== "totp" || parsed.secret.bytes.length !== HmacKeyLength[options.algorithm]) {
    throw new Error("Unexpected enrollment settings");
  }
  const token = new TOTP(hmac, { ...parsed, window: 1 });
  if (!(await token.checkCode("94287082", { now: new Date(60000) }))) {
    throw new Error("Expected the previous code within the configured window");
  }
  const adapters: Hmac[] = [nodeHmac, webHmac];

  for (const adapter of adapters) {
    const code = await totp(adapter, options);
    if (code !== "94287082") {
      throw new Error("Unexpected code from packed library: " + code);
    }
  }
}

void check();
`;

const directory = mkdtempSync(join(tmpdir(), "otp-io-consumer-"));
const tsc = fileURLToPath(
  new URL("../node_modules/typescript/bin/tsc", import.meta.url)
);

async function checkBundleSize() {
  const entry = join(directory, "browser.js");
  writeFileSync(
    entry,
    `
    export { generateKey, importKey, totp } from "otp-io";
    export { hmac, randomBytes } from "otp-io/crypto";
  `
  );
  const [bundle] = await build({
    configFile: false,
    root: directory,
    build: {
      write: false,
      lib: { entry, name: "otp", formats: ["iife"] }
    }
  });
  const { code } = bundle.output[0];
  const size = gzipSync(code).length;
  console.log(`Browser bundle: ${size} bytes gzipped`);
  if (size > 4096) {
    throw new Error(`Browser bundle exceeds 4 KiB compressed (${size} bytes)`);
  }
}

try {
  execFileSync(
    process.execPath,
    [
      process.env.npm_execpath,
      "install",
      "--no-save",
      "--no-audit",
      "--no-fund",
      "--ignore-scripts",
      resolve(tarball)
    ],
    { cwd: directory, stdio: "inherit" }
  );

  writeFileSync(join(directory, "consumer.cts"), consumer);
  writeFileSync(
    join(directory, "consumer.mts"),
    `
// @ts-expect-error The ESM entry point has named exports only.
import otp from "otp-io";
${consumer}`
  );

  execFileSync(
    process.execPath,
    [
      tsc,
      "--strict",
      "--target",
      "ES2022",
      "--module",
      "NodeNext",
      "consumer.cts",
      "consumer.mts"
    ],
    { cwd: directory, stdio: "inherit" }
  );

  execFileSync(
    process.execPath,
    [
      tsc,
      "--strict",
      "--target",
      "ES2022",
      "--module",
      "ESNext",
      "--moduleResolution",
      "bundler",
      "--allowSyntheticDefaultImports",
      "false",
      "--ignoreDeprecations",
      "6.0",
      "--noEmit",
      "node_modules/otp-io/index.d.ts",
      "consumer.mts"
    ],
    { cwd: directory, stdio: "inherit" }
  );

  for (const extension of ["cjs", "mjs"]) {
    execFileSync(process.execPath, [`consumer.${extension}`], {
      cwd: directory,
      stdio: "inherit"
    });
  }
  await checkBundleSize();
} finally {
  rmSync(directory, { recursive: true, force: true });
}
