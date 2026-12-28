# Maintaining the otp-io documentation

The documentation lives at [otp.xxhax.com](https://otp.xxhax.com/). Run commands from the repository root with Node.js 22.13+ or 24 and npm. The documentation is deployed separately from the npm package.

## Build and preview

```sh
npm ci
npm run check:docs
npm run check:site
npx wrangler@4.177.0 dev --local
```

- Edit guides in [docs/guides](../docs/guides). Register new guides in the ordered list in [build.mjs](./build.mjs). Use relative Markdown links to source files, including API pages. A guide file name determines its public URL.
- For API changes, update JSDoc and run `npm run build:docs`. TypeDoc owns [docs/api](../docs/api). The site reads these files without modifying them.
- `npm run build:site` builds the package, clears the ignored site/output directory, renders HTML and Markdown, and bundles the local Web Crypto example. Restart Wrangler after rebuilding so it picks up the complete directory. The search index, sitemap, llms.txt and llms-full.txt are generated from the same sources. The default origin comes from package.json. Set `SITE_URL=http://localhost:8787` for local absolute links.
- `npm run check:site` also checks local links, fragments, titles, canonical URLs and sitemap entries. It compiles the TypeScript fences from the guides and README, executes them and checks console output against trailing comments. Use only public test data. Avoid logging generated keys and enrollment URIs.
- Test both example modes for each package version, search with the slash shortcut and mobile navigation. Without JavaScript, the two examples and expected outputs are visible together. The site uses a local Inter font with its license at [/inter-license.txt](https://otp.xxhax.com/inter-license.txt).

The quick start uses the current build and pinned npm aliases for 1.2.8 and 1.3.0. The selector changes the install command, snippets and local demo together. Link to a version with `/?version=1.2.8`. The guides and reference describe the current version. When editing the quick start, check the version variants in [examples.mjs](./examples.mjs) and [demo.js](./demo.js).

## Test the 2FA tools

The two guides under /tools/ include static instructions and code examples. Only these pages load the interactive controls. Keep the QR dependency in devDependencies and ship its MIT license with the static site. Avoid analytics, form submissions and storage of keys or enrollment links.

- At /tools/2fa-generator/, use the public example. With the clock set to 59 seconds since the Unix epoch, expect 287082 with one second left. Check rollover, an invalid row between valid rows and copying codes in input order.
- At /tools/otpauth-qr-code/, decode the example SVG offline and compare it to the example URI. Switch to HOTP and check that the counter replaces the period. Clear the fields and check that the download and setup link disappear.
- Check both pages in the network inspector. Editing values and generating codes should make no HTTP requests. Test narrow screens and right-to-left labels. Use public examples only.

## Test the Passport.js guide

Run this additional check after building the package. The test dependencies stay under site/node_modules and are excluded from the static build and npm package.

```sh
npm install --prefix site --no-save --no-package-lock --ignore-scripts express@5.3.0 express-session@1.19.0 passport@0.7.0 supertest@7.3.2 @electric-sql/pglite@0.6.4
node site/check-passport.mjs
```

The check runs the guide’s JavaScript blocks together against Express, Passport, express-session and an in-memory PostgreSQL database. A local Passport strategy stands in for the provider. It exercises the session boundary and concurrent code submissions without external credentials. Provider validation, production session storage, CSRF protection, rate limits and key management remain application responsibilities.

## Publish

Deploy the static assets to the existing **otp-io** Cloudflare Worker using an authorized Wrangler session for the account that owns xxhax.com. The custom domain **otp.xxhax.com** is managed in Workers & Pages under Settings → Domains & Routes. The Workers subdomain and preview URLs are disabled. The Yandex ownership TXT record must remain on the subdomain.

```sh
unset SITE_URL
npm run check:docs
npm run check:site
npx wrangler@4.177.0 deploy
```

Check HTTPS, /sitemap.xml, /robots.txt, /index.md, /llms.txt and /llms-full.txt. Verify /totp redirects to /totp/ and a missing path serves the custom 404. If needed, roll back to the previous Worker version from Deployments. Deploying the documentation does not publish a package or merge a branch.

## Discovery

Google Search Console uses the xxhax.com domain property. Yandex Webmaster uses https://otp.xxhax.com/. Both use the same [sitemap](https://otp.xxhax.com/sitemap.xml). Monitor crawl results separately from submission receipts.

The [Context7 configuration](../context7.json) targets the public repository's default branch. After merge, use [Add Library](https://context7.com/add-library) with the repository URL and check that searching for otp-io and parseKeyUri returns this project. The npm description, README, homepage and keywords reach the registry on the next package release.

## Languages and indexing

English lives at the root. The language menu uses ordinary links to the same route in each locale. For example, /ru/totp/ and /ja/totp/ share the same heading IDs as /totp/. The URL determines the language. There is no automatic locale redirect. Each page has its own canonical URL, reciprocal hreflang links and an English x-default. The sitemap lists every HTML translation. Search, Markdown and both llms files use the local prefix.

1. Edit the English Markdown or template. Run `node site/build.mjs --messages` to export an empty catalog to `node_modules/.cache/otp-io-messages.json` without changing the current output.
2. Update [the translations](./locales) by matching English keys. For a new locale, register the URL code, native name, Open Graph locale, language tag and direction in [i18n.mjs](./i18n.mjs). The zh prefix denotes Simplified Chinese (zh-Hans).
3. Translate complete paragraphs, list items, headings and table cells. Keep backtick code and numbered link targets such as `[label](1)` intact. Link destinations come from the source. Code blocks are shared across languages.
4. Run `npm run check:site`. Missing translations, changed code, broken fragments or inconsistent alternates fail the check. Review the rendered guide, API, language picker and search at mobile and desktop widths. Check right-to-left text alongside left-to-right code for Arabic.
