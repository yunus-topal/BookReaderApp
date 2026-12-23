import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-ignore: node runs the TypeScript file directly
import { sentenceAround } from '../src/sentence.ts';

/** Marks the selection with [brackets] so that the examples stay readable. */
function around(marked: string) {
  const [before, rest] = marked.split('[');
  const [selection, after] = rest.split(']');
  return sentenceAround(before, selection, after);
}

test('finds the sentence in the middle, at the start and at the end', () => {
  assert.equal(around('Er kam. Der [Zug] fuhr ein. Es war hell.'), 'Der Zug fuhr ein.');
  assert.equal(around('Der [Zug] fuhr ein. Es war hell.'), 'Der Zug fuhr ein.');
  assert.equal(around('Er kam. Es war [hell].'), 'Es war hell.');
  assert.equal(around('Er kam. [Es war hell.] Sie ging.'), 'Es war hell.');
});

test('keeps every sentence the selection touches', () => {
  assert.equal(around('Ja. Er [kam. Es war] hell. Gut.'), 'Er kam. Es war hell.');
});

test('keeps direct speech together with who said it', () => {
  assert.equal(
    around('Er sah auf. »Wie machst du [das]?«, fragte Jonas. Sie schwieg.'),
    '»Wie machst du das?«, fragte Jonas.',
  );
  assert.equal(around('Gut. „Warum?“ [fragte] sie. Er ging.'), '„Warum?“ fragte sie.');
});

test('separates paragraphs that run together', () => {
  assert.equal(around('Es war hell.Der [Zug] kam.»Endlich«, sagte er.'), 'Der Zug kam.');
});

test('is not fooled by abbreviations and dates', () => {
  assert.equal(around('Ja. Am 3. Mai kam Dr. [Müller] an. Gut.'), 'Am 3. Mai kam Dr. Müller an.');
  assert.equal(around('Ja. Obst, z. B. [Äpfel], ist gut. Ja.'), 'Obst, z. B. Äpfel, ist gut.');
});

test('joins wrapped lines and marks a sentence that was cut off', () => {
  assert.equal(around('Ja. Der\n   [Zug]\nkam.'), 'Der Zug kam.');
  const long = 'und weiter '.repeat(18);
  assert.equal(around(`${long}[Zug] ${long}`), `… ${long}Zug ${long.trim()} …`);
});
