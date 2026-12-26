# Security policy

Only the latest release receives security fixes.

## Reporting a vulnerability

Contact [Alexander Gribochkin](https://github.com/AlexXanderGrib) privately by
[email](mailto:me@alexxgrib.me) or [Telegram](https://t.me/AlexXanderGrib).
Include the affected version, runtime and steps to reproduce using test data.
Keep real secrets, enrollment URIs and live codes out of reports.

## Checks in this repository

The [test workflow](https://github.com/AlexXanderGrib/otp/actions/workflows/test.yml)
runs TypeScript, ESLint, formatting checks, tests with coverage and a documentation
check. It also tests the installed npm tarball and bundles a browser entry.
The package has no runtime dependencies.
