#!/usr/bin/env node
/**
 * One-off initial fetch helper. Runs the same pipeline as `npm run sync`
 * (scripts/sync-notion.mjs): pulls all public Notion collections once,
 * strips CJK characters and writes src/data/*.json.
 */
import { runSync } from './sync-notion.mjs';

runSync().catch((err) => {
  console.error('\nInitial data fetch failed:', err?.stack || err);
  process.exit(1);
});
