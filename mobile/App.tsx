import { useState } from 'react';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccessCodeDialog } from './src/AccessCodeDialog';
import { HomeScreen } from './src/HomeScreen';
import { ReaderScreen } from './src/ReaderScreen';
import type { Book } from './src/books';
import { prepareDatabase } from './src/savedWords';
import { useAccessCode } from './src/useAccessCode';
import { WordsScreen } from './src/WordsScreen';

export default function App() {
  const [book, setBook] = useState<Book | null>(null);
  const [showingWords, setShowingWords] = useState(false);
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
  } else if (showingWords) {
    screen = <WordsScreen onClose={() => setShowingWords(false)} />;
  } else {
    screen = (
      <HomeScreen
        hasCode={code !== null}
        onEnterCode={enterCode}
        onOpen={setBook}
        onShowWords={() => setShowingWords(true)}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SQLiteProvider databaseName="words.db" onInit={prepareDatabase}>
        {screen}
      </SQLiteProvider>
      {enteringCode && (
        <AccessCodeDialog onSave={saveCode} onClose={() => setEnteringCode(false)} />
      )}
    </SafeAreaProvider>
  );
}
