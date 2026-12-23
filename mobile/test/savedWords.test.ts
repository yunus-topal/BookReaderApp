import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  deleteWord,
  findSavedId,
  listWords,
  saveWord,
  searchWords,
  // @ts-ignore: node runs the TypeScript file directly
} from '../src/savedWords.ts';
// @ts-ignore: node runs the TypeScript file directly
import { openDatabase } from './openDatabase.ts';

const word = (original: string, translation: string) => ({
  original,
  translation,
  source: 'de' as const,
  sentence: `${original} ist ein Wort.`,
  bookTitle: 'Der Zug nach Lindau',
});

test('saves everything about a word, newest first', async () => {
  const db = await openDatabase();
  await saveWord(db, word('Zug', 'train'));
  await saveWord(db, word('Haus', 'house'));
  const words = await listWords(db);
  assert.deepEqual(words.map(w => w.original), ['Haus', 'Zug']);
  const { id, savedAt, ...rest } = words[1];
  assert.deepEqual(rest, word('Zug', 'train'));
  assert.ok(Math.abs(Date.now() - savedAt) < 5000);
});

test('saves the same word once, but keeps different meanings', async () => {
  const db = await openDatabase();
  for (const meaning of ['bank', 'bank', 'bench']) await saveWord(db, word('Bank', meaning));
  assert.equal((await listWords(db)).length, 2);
});

test('treats a capital at the start of a sentence as the same word', async () => {
  const db = await openDatabase();
  await saveWord(db, word('Ich', 'I'));
  await saveWord(db, word('ich', 'I'));
  await saveWord(db, word('Über', 'About'));
  await saveWord(db, word('über', 'about'));
  assert.deepEqual((await listWords(db)).map(w => w.original), ['Über', 'Ich']);
});

test('keeps words apart when the capital changes the meaning', async () => {
  const db = await openDatabase();
  await saveWord(db, word('Essen', 'food'));
  await saveWord(db, word('essen', 'to eat'));
  assert.equal((await listWords(db)).length, 2);
  assert.equal(await findSavedId(db, word('Sie', 'you')), null);
});

test('deletes a word', async () => {
  const db = await openDatabase();
  await saveWord(db, word('Zug', 'train'));
  const id = await findSavedId(db, word('Zug', 'train'));
  await deleteWord(db, id!);
  assert.equal(await findSavedId(db, word('Zug', 'train')), null);
});

test('searches both languages, ignoring case for umlauts too', async () => {
  const db = await openDatabase();
  await saveWord(db, word('Äpfel', 'apples'));
  await saveWord(db, word('Zug', 'train'));
  const words = await listWords(db);
  const find = (query: string) => searchWords(words, query).map(w => w.original);
  assert.deepEqual(find('äpf'), ['Äpfel']);
  assert.deepEqual(find(' TRAIN '), ['Zug']);
  assert.deepEqual(find('lindau'), ['Zug', 'Äpfel']);
  assert.deepEqual(find(''), ['Zug', 'Äpfel']);
  assert.deepEqual(find('xyz'), []);
});
