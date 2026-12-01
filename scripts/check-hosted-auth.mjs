// The dedicated runner provides the same hosted target guards and scoped cleanup
// for API and browser checks, without a CLI login, Docker or an email provider.
process.argv.splice(2, 0, "--e2e-only");
const separator = process.argv.indexOf("--");
if (separator < 0) process.argv.push("--", "tests/e2e/account.spec.ts");
else process.argv.splice(separator + 1, 0, "tests/e2e/account.spec.ts");
await import("./run-hosted-tests.mjs");
