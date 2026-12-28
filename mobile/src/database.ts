import type { SQLiteDatabase } from 'expo-sqlite';

/** Each entry takes the database one version up. Never change one that has been released. */
const MIGRATIONS = [
  `CREATE TABLE IF NOT EXISTS saved_words (
    id INTEGER PRIMARY KEY,
    original TEXT NOT NULL,
    translation TEXT NOT NULL,
    source TEXT NOT NULL,
    sentence TEXT NOT NULL,
    bookTitle TEXT NOT NULL,
    savedAt INTEGER NOT NULL,
    UNIQUE (source, original, translation)
  );`,
  `CREATE TABLE books (
    id INTEGER PRIMARY KEY,
    hash TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    author TEXT,
    location TEXT,
    progress REAL NOT NULL DEFAULT 0,
    openedAt INTEGER NOT NULL
  );`,
  // Words from the translator have no sentence and no book. SQLite can only drop NOT NULL by
  // copying the table.
  `CREATE TABLE new_saved_words (
    id INTEGER PRIMARY KEY,
    original TEXT NOT NULL,
    translation TEXT NOT NULL,
    source TEXT NOT NULL,
    sentence TEXT,
    bookTitle TEXT,
    savedAt INTEGER NOT NULL,
    UNIQUE (source, original, translation)
  );
  INSERT INTO new_saved_words (id, original, translation, source, sentence, bookTitle, savedAt)
    SELECT id, original, translation, source, sentence, bookTitle, savedAt FROM saved_words;
  DROP TABLE saved_words;
  ALTER TABLE new_saved_words RENAME TO saved_words;`,
];

export async function prepareDatabase(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let version = row?.user_version ?? 0; version < MIGRATIONS.length; version++) {
    await db.execAsync(
      `BEGIN; ${MIGRATIONS[version]} PRAGMA user_version = ${version + 1}; COMMIT;`,
    );
  }
}
