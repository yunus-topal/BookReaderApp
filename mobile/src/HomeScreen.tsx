import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loadSampleBook, pickBook, type Book } from './books';
import { colors } from './colors';

interface HomeScreenProps {
  hasCode: boolean;
  onEnterCode: () => void;
  onOpen: (book: Book) => void;
  onShowWords: () => void;
}

export function HomeScreen({ hasCode, onEnterCode, onOpen, onShowWords }: HomeScreenProps) {
  const [error, setError] = useState<string | null>(null);

  const open = async (load: () => Promise<Book | null>) => {
    setError(null);
    try {
      const book = await load();
      if (book) onOpen(book);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.title}>Reader test</Text>
      <Text style={styles.body}>
        Swipe or tap the edges to turn pages. Long-press a word to translate it, then drag the
        handles to take in a phrase.
      </Text>
      <View style={styles.buttons}>
        <Pressable style={styles.primary} onPress={() => open(pickBook)}>
          <Text style={styles.primaryText}>Open one of my books</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={() => open(loadSampleBook)}>
          <Text style={styles.secondaryText}>Open the sample story</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={onShowWords}>
          <Text style={styles.secondaryText}>Saved words</Text>
        </Pressable>
        <Pressable style={styles.link} onPress={onEnterCode}>
          <Text style={styles.secondaryText}>
            {hasCode ? 'Change access code' : 'Enter access code'}
          </Text>
        </Pressable>
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  body: { marginTop: 12, fontSize: 16, lineHeight: 24, color: colors.subtle },
  buttons: { marginTop: 32, gap: 12 },
  primary: { padding: 16, borderRadius: 12, alignItems: 'center', backgroundColor: colors.accent },
  primaryText: { fontSize: 16, fontWeight: '600', color: colors.onAccent },
  secondary: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryText: { fontSize: 16, fontWeight: '600', color: colors.accent },
  link: { padding: 16, alignItems: 'center' },
  error: { marginTop: 16, color: colors.error },
});
