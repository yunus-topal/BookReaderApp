import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import {
  addBook,
  listBooks,
  markOpened,
  removeBook,
  saveDetails,
  savePosition,
  // @ts-ignore: node runs the TypeScript file directly
} from '../src/library.ts';
// @ts-ignore: node runs the TypeScript file directly
import { openDatabase } from './openDatabase.ts';

const at = (totalProgression?: number) => ({
  href: 'c1.xhtml',
  type: 'application/xhtml+xml',
  locations: { progression: 0.5, totalProgression },
});

test('remembers where the reader stopped', async () => {
  const db = await openDatabase();
  const book = await addBook(db, 'aaa', 'zug.epub');
  assert.equal(book.location, null);
  await savePosition(db, book.id, at(0.4));
  const [saved] = await listBooks(db);
  assert.deepEqual(saved.location, at(0.4));
  assert.equal(saved.progress, 0.4);

  await savePosition(db, book.id, at(undefined));
  assert.equal((await listBooks(db))[0].progress, 0.4);
});

test('adding the same file again brings back its place and title', async () => {
  const db = await openDatabase();
  const book = await addBook(db, 'aaa', 'zug.epub');
  await saveDetails(db, book.id, 'Der Zug', 'A. Autor');
  await savePosition(db, book.id, at(0.4));
  const again = await addBook(db, 'aaa', 'copy of zug.epub');
  assert.equal(again.id, book.id);
  assert.equal(again.title, 'Der Zug');
  assert.equal(again.author, 'A. Autor');
  assert.equal(again.progress, 0.4);
  assert.equal((await listBooks(db)).length, 1);
});

test('lists the last opened book first, and removes books', async () => {
  const db = await openDatabase();
  const first = await addBook(db, 'aaa', 'First');
  const second = await addBook(db, 'bbb', 'Second');
  await new Promise(resolve => setTimeout(resolve, 5));
  await markOpened(db, first.id);
  assert.deepEqual((await listBooks(db)).map(b => b.title), ['First', 'Second']);
  await removeBook(db, first.id);
  assert.deepEqual((await listBooks(db)).map(b => b.id), [second.id]);
});

test('an update from the last test app keeps its saved words', async () => {
  const sqlite = new DatabaseSync(':memory:');
  // The database exactly as version 0.3.0 created it.
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS saved_words (
      id INTEGER PRIMARY KEY, original TEXT NOT NULL, translation TEXT NOT NULL,
      source TEXT NOT NULL, sentence TEXT NOT NULL, bookTitle TEXT NOT NULL,
      savedAt INTEGER NOT NULL, UNIQUE (source, original, translation)
    );
    INSERT INTO saved_words VALUES (1, 'Zug', 'train', 'de', 'Der Zug kam.', 'Buch', 1);
    PRAGMA user_version = 1;
  `);
  let db = await openDatabase(sqlite);
  await addBook(db, 'aaa', 'Zug');
  db = await openDatabase(sqlite);
  assert.equal((await listBooks(db)).length, 1);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM saved_words').get()!.n, 1);
});
