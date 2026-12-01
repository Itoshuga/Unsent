import { readFile, writeFile } from "node:fs/promises";
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
const rows = [];
for (const [location, pkg] of Object.entries(lock.packages)) {
  if (!location) continue;
  const name =
    pkg.name || location.slice(location.lastIndexOf("node_modules/") + 13);
  rows.push({
    name,
    version: pkg.version,
    license: pkg.license || "REVIEW_REQUIRED",
    development: !!pkg.dev,
    optional: !!pkg.optional,
    resolved: pkg.resolved,
    integrity: pkg.integrity,
  });
}
rows.sort(
  (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version),
);
await writeFile(
  "docs/dependency-inventory.json",
  JSON.stringify(
    { lockfileVersion: lock.lockfileVersion, packages: rows },
    null,
    2,
  ) + "\n",
);
console.log(
  `Inventoried ${rows.length} locked packages. ${rows.filter((p) => p.license === "REVIEW_REQUIRED").length} have missing license identifiers. Conditional licenses still require review before distribution.`,
);
