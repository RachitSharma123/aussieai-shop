#!/usr/bin/env node
// Slop-word lint: fails the build when marketing boilerplate sneaks into copy.
// Word list comes from Dec 2026 research: hands-on audits of 120+ AI-built sites
// flagged these exact words as the "AI look" fingerprint. Scans visible-copy
// file types under src/ (CSS is excluded, `transform: scale(1)` is innocent).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(process.cwd(), 'src');
const EXTENSIONS = ['.astro', '.ts', '.js', '.md', '.mdx'];
const BANNED = [
  'unlock',
  'empower',
  'seamless',
  'transform',
  'supercharge',
  'game-changer',
  'gamechanger',
  'cutting-edge',
  'delve',
  'dive into',
  'deep dive',
  'harness',
  'leverage',
  'robust',
  'holistic',
  'elevate',
  'revolution',
  'fast-paced',
  'ever-evolving',
  'ever-changing',
  "in today's",
  'look no further',
  'tapestry',
  'navigate the',
  'navigate your',
  "whether you're",
  'not just .* but',
];

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return EXTENSIONS.some((ext) => entry.name.endsWith(ext)) ? [full] : [];
  });
}

const offenders = [];
for (const file of walk(ROOT)) {
  if (statSync(file).isFile() === false) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, index) => {
    // Skip lines that are clearly code, not copy: CSS-ish properties and method calls.
    if (/\.transform\(|text-transform|transform\s*[:=]|scale\(|translate\(/.test(line)) return;
    for (const word of BANNED) {
      const pattern = new RegExp(`(?<![\\w-])${word.replace('-', '[\\s-]')}(?![\\w-])`, 'i');
      if (pattern.test(line)) {
        offenders.push({ file: file.replace(ROOT, 'src'), line: index + 1, word, text: line.trim().slice(0, 120) });
      }
    }
  });
}

if (offenders.length) {
  console.error('\n✗ slop-word lint failed — AI-boilerplate language found in copy:\n');
  for (const { file, line, word, text } of offenders) {
    console.error(`  ${file}:${line}  [${word}]  ${text}`);
  }
  console.error('\nRewrite these in plain, specific language. See how-we-create-content for the house style.\n');
  process.exit(1);
}

console.log('✓ slop-word lint passed: no boilerplate language in src copy.');
