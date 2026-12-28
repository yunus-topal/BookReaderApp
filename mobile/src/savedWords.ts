import type { SQLiteDatabase } from 'expo-sqlite';
import type { BookLanguage } from './translation';

export interface NewWord {
  original: string;
  translation: string;
  /** The language of the original. */
  source: BookLanguage;
  /** Where the word was read. Both are null for a word from the translator. */
  sentence: string | null;
  bookTitle: string | null;
}

export interface SavedWord extends NewWord {
  id: number;
  savedAt: number;
}

type WordMeaning = Pick<NewWord, 'source' | 'original' | 'translation'>;

/** Saving a word again with the same meaning keeps the first one. */
export async function saveWord(db: SQLiteDatabase, word: NewWord): Promise<void> {
  if ((await findSavedId(db, word)) !== null) return;
  await db.runAsync(
    `INSERT INTO saved_words (original, translation, source, sentence, bookTitle, savedAt)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [word.original, word.translation, word.source, word.sentence, word.bookTitle, Date.now()],
  );
}

/**
 * Finds a word by its meaning, ignoring case. "Ich" at the start of a sentence and "ich" are both
 * "I", so they are one word. "Essen" (food) and "essen" (to eat) differ in their translation, so
 * they stay two.
 */
export async function findSavedId(db: SQLiteDatabase, word: WordMeaning): Promise<number | null> {
  // Compared here because SQLite only ignores case for A to Z, not for Ä, Ö and Ü.
  const rows = await db.getAllAsync<{ id: number; original: string; translation: string }>(
    'SELECT id, original, translation FROM saved_words WHERE source = ? ORDER BY id',
    [word.source],
  );
  const original = word.original.toLowerCase();
  const translation = word.translation.toLowerCase();
  const match = rows.find(
    row =>
      row.original.toLowerCase() === original && row.translation.toLowerCase() === translation,
  );
  return match?.id ?? null;
}

export async function deleteWord(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM saved_words WHERE id = ?', [id]);
}

/** Newest first. */
export function listWords(db: SQLiteDatabase): Promise<SavedWord[]> {
  return db.getAllAsync<SavedWord>('SELECT * FROM saved_words ORDER BY savedAt DESC, id DESC');
}

/** Searches both languages, the sentences and the book titles, ignoring case. */
export function searchWords(words: SavedWord[], query: string): SavedWord[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return words;
  return words.filter(word =>
    [word.original, word.translation, word.sentence, word.bookTitle].some(text =>
      text?.toLowerCase().includes(wanted),
    ),
  );
}
