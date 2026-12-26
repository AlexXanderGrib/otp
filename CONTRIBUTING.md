# Contributing

1. This repository uses [conventional commits](https://www.conventionalcommits.org/en/v1.0.0/) methodology
2. Emojis in commits are allowed

## Development

For development, use Node.js 22.13+ on the 22.x line, Node.js 24 or Node.js 26. Run `npm ci`, then `npm run typecheck`, `npm run lint` and `npm test -- --coverage`. Vite produces an ES2022 module build. TypeScript emits declarations and TypeDoc generates the API reference when you run `npm run build`.

Run `npm run build:docs` to regenerate the [Markdown API reference](./docs/api/README.md) from JSDoc. Include the generated files with API changes. Run `npm run check:docs` to compare them with a fresh build without modifying the reference. Both CI and the release workflow fail on TypeDoc warnings or differences, including missing and extra pages.

Run `npm pack` and pass the resulting tarball to `npm run test:package -- <tarball>` to verify that `import` and `require()` load the same ES modules. CI also runs these checks on Node.js 20.19.0 and 22.12.0. The npm tarball limit is 16 KiB and the gzipped browser bundle limit is 2 KiB.

## Set up npm Trusted Publishing

After `.github/workflows/publish.yml` is on GitHub, sign in to npm as a maintainer of `otp-io`. In the package's **Settings**, add a **GitHub Actions** trusted publisher with these values.

| npm setting | Value |
| --- | --- |
| Organization or user | `AlexXanderGrib` |
| Repository | `otp` |
| Workflow filename | `publish.yml` |
| Environment name | Leave blank |
| Allowed actions | Enable direct `npm publish` |

When ready to release, update `package.json` and `package-lock.json` together with `npm version <version> --no-git-tag-version` using an unpublished version. Merge the version bump, then publish a GitHub Release from that commit with the matching `v<version>` tag. A published stable release uses npm's `latest` tag. A published prerelease uses `next`.

The workflow tests the packed tarball and publishes that artifact with provenance using GitHub's OIDC identity. The repository and package must be public for provenance. A successful publish displays provenance on the package version page on npm. [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)
