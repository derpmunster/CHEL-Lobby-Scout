import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { test } from 'node:test';

/** A circle of imports can leave a colour or font undefined on a phone without any error. */
test('no files import each other in a circle', () => {
  const links = new Map<string, string[]>();
  for (const file of globSync('src/**/*.{ts,tsx}')) {
    const found = [...readFileSync(file, 'utf8').matchAll(/^import (?!type )[^;]*? from '(\.[^']+)';/gms)].map((m) => normalize(join(dirname(file), m[1])));
    links.set(normalize(file), found.map((f) => [`${f}.ts`, `${f}.tsx`].find(existsSync)).filter((f): f is string => !!f));
  }
  assert.ok(links.size > 20);
  const done = new Set<string>();
  const visit = (file: string, path: string[]) => {
    assert.ok(!path.includes(file), [...path.slice(path.indexOf(file)), file].join(' -> '));
    if (done.has(file)) return;
    for (const next of links.get(file) ?? []) visit(next, [...path, file]);
    done.add(file);
  };
  for (const file of links.keys()) visit(file, []);
});
