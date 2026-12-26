# Maintaining the otp-io documentation

The documentation lives at [otp.xxhax.com](https://otp.xxhax.com/). Run commands from the repository root with Node.js 22.13+ or 24 and npm. The site is built independently of the npm package.

## Build and preview

```sh
npm ci
npm run check:docs
npm run check:site
npx wrangler@4.177.0 dev --local
```

- Edit guides in [docs/guides](../docs/guides). Register new guides in the ordered list in [build.mjs](./build.mjs). Use relative Markdown links to source files, including API pages. A guide file name determines its public URL.
- For API changes, update JSDoc and run `npm run build:docs`. TypeDoc owns [docs/api](../docs/api). The site reads these files without modifying them.
- `npm run build:site` builds the package, clears the ignored site/output directory, renders HTML and Markdown, and bundles the local Web Crypto example. The search index, sitemap, llms.txt and llms-full.txt are generated from the same sources. The default origin comes from package.json. Set `SITE_URL=http://localhost:8787` for local absolute links.
- `npm run check:site` also checks local links, fragments, titles, canonical URLs and sitemap entries. It compiles the TypeScript fences from the guides and README, executes them and checks console output against trailing comments. Use only public test data. Avoid logging generated keys and enrollment URIs.
- Test both example modes, search with the slash shortcut and mobile navigation. Without JavaScript, the two examples and expected outputs are visible together. The site uses a local Inter font with its license at [/inter-license.txt](https://otp.xxhax.com/inter-license.txt).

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
