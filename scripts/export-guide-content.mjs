// Writes the guide content the iOS app bundles (GraftKit/Sources/GraftKit/Resources/content.json)
// from src/content/phases.ts, so both apps show the same default texts.
//   node --experimental-strip-types scripts/export-guide-content.mjs <version YYYY-MM-DD> > content.json
import { CONTENT_REVIEW_STATUS, PHASES, SYMPTOMS } from "../src/content/phases.ts";

const version = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(version ?? "")) {
  console.error("usage: export-guide-content.mjs <version YYYY-MM-DD>");
  process.exit(1);
}

const content = {
  review: CONTENT_REVIEW_STATUS,
  version,
  phases: PHASES.map(({ key, fromDay, toDay, name, cards }) => ({ key, fromDay, toDay, name, cards })),
  symptoms: SYMPTOMS.map(({ key, type, fromDay, toDay, label, explanation }) => ({ key, type, fromDay, toDay, label, explanation })),
};
process.stdout.write(JSON.stringify(content, null, 2) + "\n");
