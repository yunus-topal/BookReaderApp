import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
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

test('keeps words from the translator next to those from books', async () => {
  const db = await openDatabase();
  const typed = { ...word('Bahnhof', 'station'), sentence: null, bookTitle: null };
  await saveWord(db, word('Zug', 'train'));
  await saveWord(db, typed);
  const words = await listWords(db);
  assert.deepEqual(words.map(w => w.bookTitle), [null, 'Der Zug nach Lindau']);
  assert.deepEqual(searchWords(words, 'station').map(w => w.original), ['Bahnhof']);
  assert.deepEqual(searchWords(words, 'lindau').map(w => w.original), ['Zug']);
  assert.notEqual(await findSavedId(db, word('Bahnhof', 'station')), null);
});

test('keeps the words that were saved before the translator was added', async () => {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE saved_words (
      id INTEGER PRIMARY KEY, original TEXT NOT NULL, translation TEXT NOT NULL,
      source TEXT NOT NULL, sentence TEXT NOT NULL, bookTitle TEXT NOT NULL,
      savedAt INTEGER NOT NULL, UNIQUE (source, original, translation)
    );
    INSERT INTO saved_words VALUES (7, 'Zug', 'train', 'de', 'Der Zug kam.', 'Lindau', 123);
    PRAGMA user_version = 2;`);
  const db = await openDatabase(sqlite);
  assert.deepEqual(await listWords(db), [
    {
      id: 7,
      original: 'Zug',
      translation: 'train',
      source: 'de',
      sentence: 'Der Zug kam.',
      bookTitle: 'Lindau',
      savedAt: 123,
    },
  ]);
});
