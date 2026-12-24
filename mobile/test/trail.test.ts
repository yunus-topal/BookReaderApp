import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-ignore: node runs the TypeScript file directly
import { goBack, leave, parseTrail } from '../src/trail.ts';

const HOUR = 60 * 60 * 1000;
const EMPTY = parseTrail(null, 0);
const at = (href: string) => ({ href, type: 'application/xhtml+xml' });
const hrefs = (trail: { places: { href: string }[] }) => trail.places.map(({ href }) => href);

test('undoes several jumps one by one', () => {
  let trail = leave(EMPTY, at('first'), 1);
  trail = leave(trail, at('second'), 2);
  trail = leave(trail, at('third'), 3);
  assert.deepEqual(hrefs(trail), ['first', 'second', 'third']);
  trail = goBack(trail, 4);
  assert.deepEqual(hrefs(trail), ['first', 'second']);
  trail = leave(trail, at('third'), 5);
  assert.deepEqual(hrefs(trail), ['first', 'second', 'third']);
  trail = goBack(goBack(goBack(trail, 6), 7), 8);
  assert.deepEqual(hrefs(trail), []);
});

test('is kept for a day, and starts over when it is older or broken', () => {
  const trail = leave(EMPTY, at('first'), HOUR);
  const stored = JSON.stringify(trail);
  assert.deepEqual(parseTrail(stored, 24 * HOUR), trail);
  assert.deepEqual(parseTrail(stored, 26 * HOUR), EMPTY);
  for (const broken of ['', '{', 'null', '{}']) {
    assert.deepEqual(parseTrail(broken, 0), EMPTY);
  }
});
