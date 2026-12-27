import { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addSampleBook, deleteBook, pickBooks } from './bookFiles';
import type { Colors } from './colors';
import { listBooks, type Book } from './library';
import { SettingsButton } from './SettingsButton';
import { useStyles } from './SettingsContext';
import { SettingsPanel } from './SettingsPanel';

interface LibraryScreenProps {
  hasCode: boolean;
  onEnterCode: () => void;
  onOpen: (book: Book) => void;
  onShowWords: () => void;
  onShowTranslator: () => void;
}

export function LibraryScreen({
  hasCode,
  onEnterCode,
  onOpen,
  onShowWords,
  onShowTranslator,
}: LibraryScreenProps) {
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  const [books, setBooks] = useState<Book[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showingSettings, setShowingSettings] = useState(false);

  useEffect(() => {
    if (!showingSettings) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setShowingSettings(false);
      return true;
    });
    return () => subscription.remove();
  }, [showingSettings]);

  const refresh = useCallback(async () => {
    try {
      setBooks(await listBooks(db));
    } catch {
      setError("Your books couldn't be loaded.");
    }
  }, [db]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = async (load: () => Promise<void>) => {
    setError(null);
    setAdding(true);
    try {
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setAdding(false);
    }
  };

  const openSample = async () => onOpen(await addSampleBook(db));

  /** A single book opens right away. Several stay in the list to choose from. */
  const addPicked = async () => {
    const { added, failed } = await pickBooks(db);
    if (failed.length > 0) setError(`Couldn't add ${failed.join(', ')}.`);
    if (added.length === 1 && failed.length === 0) onOpen(added[0]);
    else if (added.length > 0) await refresh();
  };

  const confirmDelete = (book: Book) => {
    Alert.alert(
      'Remove this book?',
      `${book.title}\n\nYour place in it is forgotten. Words you saved from it stay.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteBook(db, book);
            } catch {
              setError("The book couldn't be removed.");
            }
            await refresh();
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Books</Text>
        <Pressable accessibilityRole="button" onPress={onShowWords} style={styles.headerButton}>
          <Text style={styles.link}>Saved words</Text>
        </Pressable>
        <SettingsButton onPress={() => setShowingSettings(true)} />
      </View>

      <FlatList
        data={books ?? []}
        keyExtractor={book => String(book.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <BookRow book={item} onOpen={() => onOpen(item)} onDelete={() => confirmDelete(item)} />
        )}
        ListEmptyComponent={
          books ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                Add EPUBs from your phone. In a book, long-press a word to translate it, then drag
                the handles to take in a phrase.
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={adding}
                onPress={() => add(openSample)}
                style={styles.headerButton}
              >
                <Text style={styles.link}>Try the sample story</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />

      <View style={styles.footer}>
        {error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onShowTranslator}
            style={styles.action}
          >
            <Text style={styles.link}>Translate</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={adding}
            onPress={() => add(addPicked)}
            style={[styles.action, styles.add, adding && styles.disabled]}
          >
            <Text style={styles.addText}>{adding ? 'Adding…' : 'Add books'}</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={onEnterCode} style={styles.code}>
          <Text style={styles.link}>{hasCode ? 'Change access code' : 'Enter access code'}</Text>
        </Pressable>
      </View>

      {showingSettings && <SettingsPanel atScreenEdge onClose={() => setShowingSettings(false)} />}
    </SafeAreaView>
  );
}

interface BookRowProps {
  book: Book;
  onOpen: () => void;
  onDelete: () => void;
}

function BookRow({ book, onOpen, onDelete }: BookRowProps) {
  const styles = useStyles(makeStyles);
  const percent = Math.round(book.progress * 100);
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" onPress={onOpen} style={styles.book}>
        <Text style={styles.bookTitle} numberOfLines={2}>
          {book.title}
        </Text>
        {book.author && (
          <Text style={styles.author} numberOfLines={1}>
            {book.author}
          </Text>
        )}
        <View style={styles.progress}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
          <Text style={styles.percent}>{percent}%</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${book.title}`}
        onPress={onDelete}
        style={styles.delete}
      >
        <Text style={styles.deleteText}>✕</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 16,
      paddingRight: 4,
      paddingVertical: 8,
    },
    headerButton: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' },
    title: { flex: 1, fontSize: 28, fontWeight: '700', color: colors.text },
    link: { fontSize: 16, fontWeight: '600', color: colors.accent },
    list: { flexGrow: 1 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    book: { flex: 1, paddingVertical: 16, paddingLeft: 16 },
    bookTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
    author: { marginTop: 2, fontSize: 14, color: colors.subtle },
    progress: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
    track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
    fill: { height: 4, borderRadius: 2, backgroundColor: colors.accent },
    percent: { minWidth: 36, fontSize: 12, color: colors.subtle },
    delete: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
    deleteText: { fontSize: 16, color: colors.subtle },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    emptyText: { fontSize: 16, lineHeight: 24, textAlign: 'center', color: colors.subtle },
    footer: { padding: 16, paddingBottom: 4 },
    actions: { flexDirection: 'row', gap: 12 },
    action: {
      flex: 1,
      paddingVertical: 16,
      borderWidth: 1,
      borderRadius: 12,
      borderColor: colors.accent,
      alignItems: 'center',
    },
    add: { backgroundColor: colors.accent },
    addText: { fontSize: 16, fontWeight: '600', color: colors.onAccent },
    disabled: { opacity: 0.5 },
    code: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    error: { marginBottom: 12, fontSize: 14, color: colors.error },
  });
