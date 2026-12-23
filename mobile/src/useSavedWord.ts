import { useCallback, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { deleteWord, findSavedId, saveWord, type NewWord } from './savedWords';

/** Whether a word is saved, and a way to save it or take it back. */
export function useSavedWord(word: NewWord) {
  const db = useSQLiteContext();
  const { source, original, translation } = word;
  const [savedId, setSavedId] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setFailed(false);
    findSavedId(db, { source, original, translation })
      .then(id => current && setSavedId(id))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [db, source, original, translation]);

  const toggle = useCallback(async () => {
    setFailed(false);
    try {
      if (savedId === null) await saveWord(db, word);
      else await deleteWord(db, savedId);
      setSavedId(await findSavedId(db, word));
    } catch {
      setFailed(true);
    }
  }, [db, savedId, word]);

  return { saved: savedId !== null, failed, toggle };
}
