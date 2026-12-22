import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from './src/HomeScreen';
import { ReaderScreen } from './src/ReaderScreen';
import type { Book } from './src/books';

export default function App() {
  const [book, setBook] = useState<Book | null>(null);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {book ? (
        <ReaderScreen book={book} onClose={() => setBook(null)} />
      ) : (
        <HomeScreen onOpen={setBook} />
      )}
    </SafeAreaProvider>
  );
}
