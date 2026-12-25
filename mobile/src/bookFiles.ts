import { Asset } from 'expo-asset';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';
import sampleBook from '../assets/books/sample.epub';
import { addBook, removeBook, type Book } from './library';
import { forgetTrail } from './useTrail';

function bookFile(hash: string): File {
  return new File(Paths.document, 'books', `${hash}.epub`);
}

export function bookUri(book: Book): string {
  return bookFile(book.hash).uri;
}

export async function addSampleBook(db: SQLiteDatabase): Promise<Book> {
  const [asset] = await Asset.loadAsync(sampleBook);
  if (!asset?.localUri) throw new Error('The sample story is missing from the app.');
  return keep(db, new File(asset.localUri), 'Der Zug nach Lindau');
}

export interface PickedBooks {
  added: Book[];
  /** The names of the files that couldn't be added. */
  failed: string[];
}

/** Resolves with nothing added when the user backs out of the picker. */
export async function pickBooks(db: SQLiteDatabase): Promise<PickedBooks> {
  const picked: PickedBooks = { added: [], failed: [] };
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/epub+zip',
    copyToCacheDirectory: true,
    multiple: true,
  });
  if (result.canceled) return picked;

  // One at a time, so that a bad file doesn't stop the others.
  for (const { uri, name } of result.assets) {
    const copy = new File(uri);
    try {
      picked.added.push(await keep(db, copy, name.replace(/\.epub$/i, '')));
    } catch {
      picked.failed.push(name);
    } finally {
      if (copy.exists) copy.delete();
    }
  }
  return picked;
}

/** Removes the book and its file. Words saved from it stay. */
export async function deleteBook(db: SQLiteDatabase, book: Book): Promise<void> {
  await removeBook(db, book.id);
  const file = bookFile(book.hash);
  if (file.exists) file.delete();
  await forgetTrail(book);
}

/** Copies the file into the app's own storage, where Android won't clear it away. */
async function keep(db: SQLiteDatabase, source: File, title: string): Promise<Book> {
  const hash = source.md5;
  if (!hash) throw new Error("The file couldn't be read.");

  const target = bookFile(hash);
  if (!target.exists) {
    new Directory(Paths.document, 'books').create({ intermediates: true, idempotent: true });
    await source.copy(target);
  }
  return addBook(db, hash, title);
}
