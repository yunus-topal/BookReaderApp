import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import {
  deleteWord,
  findSavedId,
  listWords,
  prepareDatabase,
  saveWord,
  searchWords,
  // @ts-ignore: node runs the TypeScript file directly
} from '../src/savedWords.ts';

/** The part of expo-sqlite that the app uses, on top of Node's own SQLite. */
async function openDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    execAsync: async (sql: string) => sqlite.exec(sql),
    runAsync: async (sql: string, params: any[]) => sqlite.prepare(sql).run(...params),
    getFirstAsync: async (sql: string, params: any[] = []) =>
      sqlite.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, params: any[] = []) =>
      sqlite.prepare(sql).all(...params).map(row => ({ ...row })),
  } as any;
  await prepareDatabase(db);
  return db;
}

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

test('keeps the words when the app starts again', async () => {
  const db = await openDatabase();
  await saveWord(db, word('Zug', 'train'));
  await prepareDatabase(db);
  assert.equal((await listWords(db)).length, 1);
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
