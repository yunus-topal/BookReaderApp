import { useCallback, useState } from 'react';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccessCodeDialog } from './src/AccessCodeDialog';
import { prepareDatabase } from './src/database';
import type { Book } from './src/library';
import { LibraryScreen } from './src/LibraryScreen';
import { ReaderScreen } from './src/ReaderScreen';
import { SettingsProvider, useSettings } from './src/SettingsContext';
import { useAccessCode } from './src/useAccessCode';
import { TranslatorScreen } from './src/TranslatorScreen';
import { WordsScreen } from './src/WordsScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <SQLiteProvider databaseName="words.db" onInit={prepareDatabase}>
          <Screens />
        </SQLiteProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { settings } = useSettings();
  const [book, setBook] = useState<Book | null>(null);
  const [page, setPage] = useState<'library' | 'words' | 'translator'>('library');
  const showLibrary = useCallback(() => setPage('library'), []);
  const { code, saveCode } = useAccessCode();
  const [enteringCode, setEnteringCode] = useState(false);
  const enterCode = () => setEnteringCode(true);

  let screen;
  if (book) {
    screen = (
      <ReaderScreen
        book={book}
        code={code}
        onEnterCode={enterCode}
        onClose={() => setBook(null)}
      />
    );
  } else if (page === 'words') {
    screen = <WordsScreen onClose={showLibrary} />;
  } else if (page === 'translator') {
    screen = <TranslatorScreen code={code} onEnterCode={enterCode} onClose={showLibrary} />;
  } else {
    screen = (
      <LibraryScreen
        hasCode={code !== null}
        onEnterCode={enterCode}
        onOpen={setBook}
        onShowWords={() => setPage('words')}
        onShowTranslator={() => setPage('translator')}
      />
    );
  }

  return (
    <>
      <StatusBar style={settings.theme === 'dark' ? 'light' : 'dark'} />
      {screen}
      {enteringCode && (
        <AccessCodeDialog onSave={saveCode} onClose={() => setEnteringCode(false)} />
      )}
    </>
  );
}
