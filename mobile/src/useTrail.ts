import { useCallback, useState } from 'react';
import Storage from 'expo-sqlite/kv-store';
import type { Locator } from 'react-native-readium';
import { fileOf } from './bookMap';
import type { Book } from './library';
import {
  goBack,
  leave,
  NO_TRAIL,
  parseTrail,
  TurnCounter,
  TURNS_TO_SETTLE,
  type Trail,
} from './trail';

const keyOf = (book: Book) => `trail:${book.hash}`;

/** Kept on the phone, so that a jump made by accident while closing the app can be undone. */
export function useTrail(book: Book) {
  const [trail, setTrail] = useState(() =>
    parseTrail(Storage.getItemSync(keyOf(book)), Date.now()),
  );
  const [counter] = useState(() => new TurnCounter());

  const update = (next: Trail, target: Locator) => {
    counter.jump(fileOf(target.href), Date.now());
    setTrail(next);
    Storage.setItemAsync(keyOf(book), JSON.stringify(next)).catch(e =>
      console.warn('The way back was not saved', e),
    );
  };

  /** Takes every place the reader comes to, and drops the trail once they read on normally. */
  const see = useCallback(
    ({ href, locations }: Locator) => {
      const turns = counter.see(fileOf(href), locations?.progression ?? 0, Date.now());
      if (turns !== TURNS_TO_SETTLE) return;
      setTrail(NO_TRAIL);
      forgetTrail(book).catch(e => console.warn('The way back was not dropped', e));
    },
    [book, counter],
  );

  return {
    previous: trail.places.at(-1),
    see,
    leave: (place: Locator, target: Locator) => update(leave(trail, place, Date.now()), target),
    goBack: (target: Locator) => update(goBack(trail, Date.now()), target),
  };
}

export async function forgetTrail(book: Book): Promise<void> {
  await Storage.removeItemAsync(keyOf(book));
}
