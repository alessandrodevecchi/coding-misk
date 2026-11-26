// The pinned list of the functions strudel.cc runs (knobs-in-note K5): the names and synonyms of the Strudel catalog
// (docs/strudel/functions.json, the packages the app installs, the build strudel.cc served when it was pinned) and the
// editor widgets strudel.cc's REPL adds (`slider`, `._scope()`, `._pianoroll()` …). «Apri su strudel.cc» must call
// nothing else; check:live-knobs compares the link's code with it. Write it again when the catalog is rebuilt for a
// new Strudel (npm run catalog:strudel), after checking that strudel.cc serves that version.
//   node --no-warnings tools/strudel-cc-list.mjs [--check]
import fs from 'node:fs';
import { WIDGETS } from '../src/live/widgets.js';

export const FILE = 'docs/strudel/strudelcc.json';
export function makeList() {
  const cat = JSON.parse(fs.readFileSync('docs/strudel/functions.json', 'utf8'));
  const names = new Set(cat.functions.flatMap(f => [f.name, ...f.synonyms]));
  for (const w of WIDGETS) names.add(`_${w}`);
  names.add('slider');
  return { pinned: 'strudel.cc as built from the packages below (the app\'s installed Strudel)', packages: cat.source.packages, functions: [...names].sort() };
}
export const readList = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));
if (process.argv[1] && process.argv[1].endsWith('strudel-cc-list.mjs')) {
  const now = makeList(), text = `${JSON.stringify(now, null, 1)}\n`;
  if (process.argv.includes('--check')) {
    const old = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
    console.log(old === text ? 'strudelcc.json up to date' : 'strudelcc.json differs from the catalog: run node tools/strudel-cc-list.mjs');
    process.exit(old === text ? 0 : 1);
  }
  fs.writeFileSync(FILE, text);
  console.log(`${FILE}: ${now.functions.length} names`);
}
