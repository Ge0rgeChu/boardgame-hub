// Writes the Sanguosha engine fixture: node scripts/test/test-i18n.mjs tests/i18n/sanguosha-capture.ts <out.json> [full.json]
import { writeFileSync } from "node:fs";
import { summarize, traceSanguosha } from "./sanguosha-trace";

const trace = traceSanguosha();
writeFileSync(process.argv[2], JSON.stringify(summarize(trace), null, 1) + "\n");
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(trace));
