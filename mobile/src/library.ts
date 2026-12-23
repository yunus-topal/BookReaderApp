import type { SQLiteDatabase } from 'expo-sqlite';
import type { Locator } from 'react-native-readium';

export interface Book {
  id: number;
  /** Names the book's file, and tells whether the same file was added before. */
  hash: string;
  title: string;
  author: string | null;
  /** Where the reader stopped, or null for a book that was never opened. */
  location: Locator | null;
  /** From 0 to 1. */
  progress: number;
  openedAt: number;
}

type BookRow = Omit<Book, 'location'> & { location: string | null };

const toBook = (row: BookRow): Book => ({
  ...row,
  location: row.location ? JSON.parse(row.location) : null,
});

/** Last read first. */
export async function listBooks(db: SQLiteDatabase): Promise<Book[]> {
  const rows = await db.getAllAsync<BookRow>('SELECT * FROM books ORDER BY openedAt DESC, id DESC');
  return rows.map(toBook);
}

/** Adds a book, or brings back the one that was added from the same file, with its position. */
export async function addBook(db: SQLiteDatabase, hash: string, title: string): Promise<Book> {
  await db.runAsync('INSERT INTO books (hash, title, openedAt) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', [
    hash,
    title,
    Date.now(),
  ]);
  const row = await db.getFirstAsync<BookRow>('SELECT * FROM books WHERE hash = ?', [hash]);
  return toBook(row!);
}

export async function markOpened(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('UPDATE books SET openedAt = ? WHERE id = ?', [Date.now(), id]);
}

/** Replaces the file name with the title and author that the book itself gives. */
export async function saveDetails(
  db: SQLiteDatabase,
  id: number,
  title: string,
  author: string | null,
): Promise<void> {
  await db.runAsync('UPDATE books SET title = ?, author = ? WHERE id = ?', [title, author, id]);
}

export async function savePosition(
  db: SQLiteDatabase,
  id: number,
  location: Locator,
): Promise<void> {
  await db.runAsync(
    'UPDATE books SET location = ?, progress = coalesce(?, progress) WHERE id = ?',
    [JSON.stringify(location), location.locations?.totalProgression ?? null, id],
  );
}

export async function removeBook(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM books WHERE id = ?', [id]);
}
