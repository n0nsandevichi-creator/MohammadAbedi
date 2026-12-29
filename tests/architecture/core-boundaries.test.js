/**
 * Architecture test — Core boundaries
 * طبق ARCHITECTURE 4.3.2:
 *  - Core نباید به Modules/Plugins وابسته باشد
 *  - Core نباید مستقیم به IndexedDB دسترسی داشته باشد (به‌جز adapter مجاز)
 */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const CORE_DIR = join(process.cwd(), 'src', 'core');
const INDEXEDDB_ADAPTER = join('src', 'core', 'storage', 'adapters', 'indexeddb.js');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
    } else if (entry.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

describe('Core boundaries', () => {
  it('src/core directory exists', () => {
    expect(existsSync(CORE_DIR)).toBe(true);
  });

  it('core files do not import modules/ or plugins/', () => {
    const files = walk(CORE_DIR);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      const bad = content.match(/from\s+['"][^'"]*(modules|plugins)\/[^'"]*['"]/g);
      expect(bad, `${file} imports modules/plugins`).toBeNull();
    }
  });

  it('core files do not call indexedDB.open directly (except storage adapter)', () => {
    const files = walk(CORE_DIR);
    for (const file of files) {
      const rel = file.slice(process.cwd().length + 1);
      if (rel === INDEXEDDB_ADAPTER) {continue;}
      const content = readFileSync(file, 'utf8');
      const bad = content.match(/\bindexedDB\s*\.\s*open\s*\(/g);
      expect(bad, `${file} calls indexedDB.open directly`).toBeNull();
    }
  });
});
