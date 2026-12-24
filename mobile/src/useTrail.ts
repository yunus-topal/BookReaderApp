import { useState } from 'react';
import Storage from 'expo-sqlite/kv-store';
import type { Locator } from 'react-native-readium';
import type { Book } from './library';
import { goBack, leave, parseTrail, type Trail } from './trail';

const keyOf = (book: Book) => `trail:${book.hash}`;

/** Kept on the phone, so that a jump made by accident while closing the app can be undone. */
export function useTrail(book: Book) {
  const [trail, setTrail] = useState(() =>
    parseTrail(Storage.getItemSync(keyOf(book)), Date.now()),
  );

  const update = (next: Trail) => {
    setTrail(next);
    Storage.setItemAsync(keyOf(book), JSON.stringify(next)).catch(e =>
      console.warn('The way back was not saved', e),
    );
  };

  return {
    previous: trail.places.at(-1),
    leave: (place: Locator) => update(leave(trail, place, Date.now())),
    goBack: () => update(goBack(trail, Date.now())),
  };
}

export async function forgetTrail(book: Book): Promise<void> {
  await Storage.removeItemAsync(keyOf(book));
}
