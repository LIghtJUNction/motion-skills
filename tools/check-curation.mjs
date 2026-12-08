#!/usr/bin/env node
/** Repository entry point for the checker shipped with the director package. */
import {pathToFileURL} from 'node:url';
import {main} from '../skills/motion-skills/scripts/check-curation.mjs';
export {validateCuration} from '../skills/motion-skills/scripts/check-curation.mjs';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
