import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { COLORS, type Colors } from './colors';
import { parseSettings, type Settings } from './settings';

const KEY = 'settings';

interface SettingsValue {
  settings: Settings;
  updateSettings: (change: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(() => parseSettings(Storage.getItemSync(KEY)));

  const updateSettings = useCallback(
    (change: Partial<Settings>) => {
      const next = { ...settings, ...change };
      setSettings(next);
      Storage.setItemAsync(KEY, JSON.stringify(next)).catch(error =>
        console.warn('The settings could not be saved', error),
      );
    },
    [settings],
  );

  const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings]);
  return <SettingsContext value={value}>{children}</SettingsContext>;
}

export function useSettings(): SettingsValue {
  const value = use(SettingsContext);
  if (!value) throw new Error('useSettings needs a SettingsProvider above it');
  return value;
}

export function useColors(): Colors {
  return COLORS[useSettings().settings.theme];
}

/** Styles in the colors of the current theme. Define `makeStyles` outside the component. */
export function useStyles<T>(makeStyles: (colors: Colors) => T): T {
  const colors = useColors();
  return useMemo(() => makeStyles(colors), [makeStyles, colors]);
}
