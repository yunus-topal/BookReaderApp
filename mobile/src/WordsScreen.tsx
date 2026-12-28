import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  BackHandler,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Colors } from './colors';
import { deleteWord, listWords, searchWords, type SavedWord } from './savedWords';
import { useColors, useStyles } from './SettingsContext';

export function WordsScreen({ onClose }: { onClose: () => void }) {
  const styles = useStyles(makeStyles);
  const colors = useColors();
  const db = useSQLiteContext();
  const [words, setWords] = useState<SavedWord[] | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const shown = useMemo(() => searchWords(words ?? [], query), [words, query]);

  useEffect(() => {
    listWords(db)
      .then(setWords)
      .catch(() => setError("Your saved words couldn't be loaded."));
  }, [db]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  const confirmDelete = (word: SavedWord) => {
    Alert.alert('Delete this word?', word.original, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteWord(db, word.id);
            setWords(current => current?.filter(({ id }) => id !== word.id) ?? null);
          } catch {
            setError("The word couldn't be deleted.");
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to start"
          onPress={onClose}
          style={styles.barButton}
        >
          <Text style={styles.barButtonText}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Saved words</Text>
      </View>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search in German or English"
        placeholderTextColor={colors.subtle}
        accessibilityLabel="Search saved words"
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.search}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={shown}
        keyExtractor={word => String(word.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <WordRow word={item} onDelete={() => confirmDelete(item)} />}
        ListEmptyComponent={
          words ? (
            <Text style={styles.empty}>
              {words.length === 0
                ? 'No saved words yet. Translate a word in a book or in the translator, then tap Save.'
                : 'No saved words match your search.'}
            </Text>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

function WordRow({ word, onDelete }: { word: SavedWord; onDelete: () => void }) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={styles.original}>{word.original}</Text>
        <Text style={styles.translation}>{word.translation}</Text>
        {word.sentence !== null && word.sentence !== word.original && (
          <Text style={styles.sentence}>{word.sentence}</Text>
        )}
        <Text style={styles.book} numberOfLines={1}>
          {word.bookTitle ?? 'From the translator'}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${word.original}`}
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
    bar: { height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
    barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    barButtonText: { fontSize: 20, color: colors.accent },
    title: { fontSize: 20, fontWeight: '700', color: colors.text },
    search: {
      marginHorizontal: 16,
      marginVertical: 8,
      padding: 12,
      fontSize: 16,
      borderWidth: 1,
      borderRadius: 10,
      borderColor: colors.border,
      color: colors.text,
    },
    list: { paddingBottom: 24 },
    row: {
      flexDirection: 'row',
      paddingLeft: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    texts: { flex: 1, paddingVertical: 14 },
    original: { fontSize: 18, fontWeight: '600', color: colors.text },
    translation: { marginTop: 2, fontSize: 16, color: colors.accent },
    sentence: { marginTop: 8, fontSize: 14, lineHeight: 20, color: colors.text },
    book: { marginTop: 6, fontSize: 12, color: colors.subtle },
    delete: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
    deleteText: { fontSize: 16, color: colors.subtle },
    empty: { padding: 24, fontSize: 16, lineHeight: 24, textAlign: 'center', color: colors.subtle },
    error: { marginHorizontal: 16, fontSize: 14, color: colors.error },
  });
