import { useCallback, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

const KEY = 'translation-access-code';

export function useAccessCode() {
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then(setCode)
      .catch(error => console.warn('The access code could not be read', error));
  }, []);

  const saveCode = useCallback(async (next: string) => {
    await SecureStore.setItemAsync(KEY, next);
    setCode(next);
  }, []);

  return { code, saveCode };
}
