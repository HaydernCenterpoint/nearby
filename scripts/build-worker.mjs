import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixtures = JSON.parse(readFileSync(join(root, "src", "lib", "da-nang.json"), "utf8"));
const output = join(root, "cloudflare", "nearby-agent");
mkdirSync(join(output, "src"), { recursive: true });
writeFileSync(join(output, "src", "listings.js"), `const listings = ${JSON.stringify(fixtures)};\nexport default listings;\n`);
console.log(`Copied ${fixtures.length} listings for the Cloudflare agent Worker.`);
