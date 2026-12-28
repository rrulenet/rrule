import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('published source maps retain local mappings without embedding TypeScript', () => {
  const dist = new URL('../dist/', import.meta.url);
  const maps = readdirSync(dist).filter(file => file.endsWith('.map'));
  assert.ok(maps.includes('index.js.map'), 'Missing entry point source map');

  for (const file of maps) {
    const map = JSON.parse(readFileSync(new URL(file, dist), 'utf8'));
    assert.equal(map.file + '.map', file);
    assert.ok(map.mappings.length > 0, file);
    assert.ok(map.sources.length > 0, file);
    assert.equal(map.sourceRoot ?? '', '', file);
    for (const source of map.sources) assert.match(source, /^\.\.\/src\/.+\.ts$/, file);
    assert.ok(!Object.hasOwn(map, 'sourcesContent'), file);

    const js = readFileSync(new URL(map.file, dist), 'utf8');
    assert.ok(js.trimEnd().endsWith(`//# sourceMappingURL=${file}`), file);
  }
});

test('the published package has no direct Temporal dependency in code or declarations', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const dist = new URL('../dist/', import.meta.url);
  const external = /temporal-(polyfill|spec|utils)|@js-temporal\/polyfill/;
  assert.doesNotMatch(Object.keys(pkg.dependencies).join(' '), external);
  for (const file of readdirSync(dist, { recursive: true })) {
    if (/\.(m?js|d\.m?ts)$/.test(file)) {
      assert.doesNotMatch(readFileSync(new URL(file, dist), 'utf8'), external, file);
    }
  }
});
