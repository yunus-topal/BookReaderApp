import { Asset } from 'expo-asset';
import * as DocumentPicker from 'expo-document-picker';
import sampleBook from '../assets/books/sample.epub';

export interface Book {
  title: string;
  uri: string;
}

export async function loadSampleBook(): Promise<Book> {
  const [asset] = await Asset.loadAsync(sampleBook);
  if (!asset?.localUri) throw new Error('The sample book is missing from the app.');
  return { title: 'Der Zug nach Lindau', uri: asset.localUri };
}

/** Resolves with null when the user backs out of the picker. */
export async function pickBook(): Promise<Book | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/epub+zip',
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const [file] = result.assets;
  return { title: file.name.replace(/\.epub$/i, ''), uri: file.uri };
}
