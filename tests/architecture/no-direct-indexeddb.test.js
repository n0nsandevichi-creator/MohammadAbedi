import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SRC_DIR = join(process.cwd(), 'src');
const ALLOWED = [join('src', 'core', 'storage', 'adapters', 'indexeddb.js')];

function walk(dir) {
  const out = [];
  if (!existsSync(dir)) {return out;}
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {out.push(...walk(full));}
    else if (entry.endsWith('.js')) {out.push(full);}
  }
  return out;
}

describe('No direct indexedDB access', () => {
  it('only the IndexedDB adapter may call indexedDB.open', () => {
    const files = walk(SRC_DIR);
    const offenders = [];
    for (const file of files) {
      const rel = file.slice(process.cwd().length + 1);
      if (ALLOWED.some((a) => rel.endsWith(a))) {continue;}
      const content = readFileSync(file, 'utf8');
      if (/indexedDB\s*\.\s*open\s*\(/.test(content)) {offenders.push(rel);}
    }
    expect(offenders).toEqual([]);
  });
});
