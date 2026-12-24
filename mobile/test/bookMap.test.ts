import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-ignore: node runs the TypeScript file directly
import { BookMap } from '../src/bookMap.ts';

const XHTML = 'application/xhtml+xml';

/** Positions the way Readium counts them, for files given as [name, how many]. */
const positions = (...files: [string, number][]) =>
  files.flatMap(([href, length]) =>
    Array.from({ length }, (_, i) => ({
      href,
      type: XHTML,
      locations: { progression: i / length },
    })),
  );
const at = (href: string, progression = 0) => ({ href, type: XHTML, locations: { progression } });

const BOOK = positions(['cover.xhtml', 1], ['c1.xhtml', 5], ['c1b.xhtml', 2], ['c2.xhtml', 2]);
const map = new BookMap(BOOK, [
  { href: 'c1.xhtml', title: 'Eins' },
  { href: 'c2.xhtml', title: 'Zwei' },
]);

test('jumps to the beginning, the end and places in between', () => {
  const place = (fraction: number) => {
    const { href, locations } = map.locatorAt(fraction)!;
    return [href, locations!.progression];
  };
  assert.deepEqual(place(0), ['cover.xhtml', 0]);
  assert.deepEqual(place(0.1), ['c1.xhtml', 0]);
  assert.deepEqual(place(0.35), ['c1.xhtml', 0.5]);
  assert.deepEqual(place(0.8), ['c2.xhtml', 0]);
  assert.deepEqual(place(1), ['c2.xhtml', 1]);
  assert.equal(new BookMap([], []).locatorAt(0.5), undefined);
});

test('stays off the end of a file, where Readium could go a page too far', () => {
  assert.equal(map.locatorAt(0.59)!.locations!.progression, 0.8);
  assert.equal(map.locatorAt(0.99)!.locations!.progression, 0.5);
  assert.equal(map.locatorAt(0.07)!.locations!.progression, 0);
});

test('a place and its fraction match in both directions', () => {
  for (const fraction of [0, 0.1, 0.35, 0.6, 0.85, 1]) {
    const back = map.fractionOf(map.locatorAt(fraction)!)!;
    assert.ok(Math.abs(back - fraction) < 1e-9, `${fraction} came back as ${back}`);
  }
  assert.equal(map.fractionOf(at('elsewhere.xhtml')), undefined);
});

test('knows the chapter of a place', () => {
  assert.deepEqual(map.chapterAt(at('cover.xhtml')), { index: -1, exact: true });
  assert.deepEqual(map.chapterAt(at('c1.xhtml', 0.9)), { index: 0, exact: true });
  assert.deepEqual(map.chapterAt(at('c1b.xhtml')), { index: 0, exact: true });
  assert.deepEqual(map.chapterAt(at('c2.xhtml')), { index: 1, exact: true });
});

test('does not guess between chapters that share a file', () => {
  const shared = new BookMap(positions(['a.xhtml', 4], ['b.xhtml', 1]), [
    { href: 'a.xhtml#eins', title: 'Eins' },
    { href: 'a.xhtml#zwei', title: 'Zwei' },
  ]);
  assert.deepEqual(shared.chapterAt(at('a.xhtml', 0.8)), { index: 0, exact: false });
  assert.deepEqual(shared.chapterAt(at('b.xhtml')), { index: 1, exact: true });
});

test('lists nested chapters, and gives headings without a place their first chapter', () => {
  const nested = new BookMap(BOOK, [
    {
      href: '#',
      title: 'Erster\n Teil',
      children: [
        { href: 'c1.xhtml', title: 'Eins' },
        { href: 'c2.xhtml', title: 'Zwei' },
      ],
    },
    { href: '#', title: 'Leer' },
    { href: 'c2.xhtml#x' },
  ]);
  assert.deepEqual(nested.chapters, [
    { title: 'Erster Teil', href: 'c1.xhtml', depth: 0 },
    { title: 'Eins', href: 'c1.xhtml', depth: 1 },
    { title: 'Zwei', href: 'c2.xhtml', depth: 1 },
  ]);
  assert.equal(nested.chapterAt(at('c1.xhtml')).index, 1);
});

test('leads to the anchor of a chapter, also with umlauts', () => {
  const href = 'c%201.xhtml#%C3%BCber';
  assert.equal(map.locatorOf({ title: 'Über', href, depth: 0 }).href, 'c%201.xhtml#über');
  assert.equal(map.locatorOf({ title: 'X', href: 'c1.xhtml#100%', depth: 0 }).href, 'c1.xhtml#100%');
});
