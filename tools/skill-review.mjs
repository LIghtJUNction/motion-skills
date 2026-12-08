#!/usr/bin/env node
import { main } from '../skills/create-motion-skill/scripts/review.mjs';

main().catch(error => { process.stderr.write(`Skill review failed: ${error.message}\n`); process.exitCode = 1; });
