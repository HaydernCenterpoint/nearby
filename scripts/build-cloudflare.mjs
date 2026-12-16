import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const pages = [
  "src/app/account/page.tsx",
  "src/app/map/page.tsx",
  "src/app/sign-in/page.tsx",
  "src/app/submit/page.tsx",
  "src/app/demo/[id]/page.tsx",
];
const originals = new Map(pages.map((file) => [file, readFileSync(file, "utf8")]));
const instantLine = /^export const instant = .*;\r?\n/m;

for (const file of pages) {
  writeFileSync(file, originals.get(file).replace(instantLine, ""));
}

try {
  const result = spawnSync("npx", ["opennextjs-cloudflare", "build"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, NEARBY_CLOUDFLARE: "1" },
  });
  process.exitCode = result.status ?? 1;
} finally {
  for (const [file, content] of originals) writeFileSync(file, content);
}
