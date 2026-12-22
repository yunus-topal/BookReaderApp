import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccessCodeDialog } from './src/AccessCodeDialog';
import { HomeScreen } from './src/HomeScreen';
import { ReaderScreen } from './src/ReaderScreen';
import type { Book } from './src/books';
import { useAccessCode } from './src/useAccessCode';

export default function App() {
  const [book, setBook] = useState<Book | null>(null);
  const { code, saveCode } = useAccessCode();
  const [enteringCode, setEnteringCode] = useState(false);
  const enterCode = () => setEnteringCode(true);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {book ? (
        <ReaderScreen
          book={book}
          code={code}
          onEnterCode={enterCode}
          onClose={() => setBook(null)}
        />
      ) : (
        <HomeScreen hasCode={code !== null} onEnterCode={enterCode} onOpen={setBook} />
      )}
      {enteringCode && (
        <AccessCodeDialog onSave={saveCode} onClose={() => setEnteringCode(false)} />
      )}
    </SafeAreaProvider>
  );
}
