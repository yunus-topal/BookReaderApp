import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-ignore: node runs the TypeScript file directly
import { goBack, leave, NO_TRAIL, parseTrail, TurnCounter } from '../src/trail.ts';

const HOUR = 60 * 60 * 1000;
const at = (href: string) => ({ href, type: 'application/xhtml+xml' });
const hrefs = (trail: { places: { href: string }[] }) => trail.places.map(({ href }) => href);

test('undoes several jumps one by one', () => {
  let trail = leave(NO_TRAIL, at('first'), 1);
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
  const trail = leave(NO_TRAIL, at('first'), HOUR);
  const stored = JSON.stringify(trail);
  assert.deepEqual(parseTrail(stored, 24 * HOUR), trail);
  assert.deepEqual(parseTrail(stored, 26 * HOUR), NO_TRAIL);
  for (const broken of [null, '', '{', 'null', '{}']) {
    assert.deepEqual(parseTrail(broken, 0), NO_TRAIL);
  }
});

test('counts page turns after a jump, but not the jump itself', () => {
  const counter = new TurnCounter();
  counter.jump('c2', 0);
  assert.equal(counter.see('c1', 0.5, 100), 0, 'still on the way');
  assert.equal(counter.see('c2', 0.857256, 200), 0, 'arrived');
  assert.equal(counter.see('c2', 0.857124, 300), 0, 'the same page');
  assert.equal(counter.see('c3', 0, 5000), 1);
  assert.equal(counter.see('c3', 0.2, 6000), 2);
  assert.equal(counter.see('c3', 0, 7000), 3, 'turning back counts too');

  counter.jump('c3', 8000);
  assert.equal(counter.see('c3', 0.6, 8100), 0, 'a new jump starts over');
});

test('counts on when a jump leads to the page that is already open', () => {
  const counter = new TurnCounter();
  counter.jump('c1', 0);
  assert.equal(counter.see('c2', 0, 10_000), 0);
  assert.equal(counter.see('c2', 0.2, 11_000), 1);
});
