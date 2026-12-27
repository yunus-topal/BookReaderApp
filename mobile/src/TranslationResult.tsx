import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import type { Colors } from './colors';
import type { NewWord } from './savedWords';
import { ERROR_MESSAGES, type TranslationRequest } from './translation';
import { useSavedWord } from './useSavedWord';
import { useTranslation } from './useTranslation';
import { useColors, useStyles } from './SettingsContext';

interface TranslationResultProps {
  request: TranslationRequest;
  /** Where the text was read, or null when it isn't from a book. */
  sentence: string | null;
  bookTitle: string | null;
  code: string | null;
  onEnterCode: () => void;
}

/** The translation with a way to save it, or what to do when there is none. */
export function TranslationResult({
  request,
  sentence,
  bookTitle,
  code,
  onEnterCode,
}: TranslationResultProps) {
  const styles = useStyles(makeStyles);
  const colors = useColors();
  const { state, retry } = useTranslation(request, code);

  if (!code) {
    return <CardLink label="Enter your access code to translate" onPress={onEnterCode} />;
  }
  if (state.status === 'loading') {
    return <ActivityIndicator color={colors.accent} style={styles.loading} />;
  }
  if (state.status === 'done') {
    return (
      <>
        <Text style={styles.translation}>{state.translation}</Text>
        <SaveButton
          original={request.text}
          translation={state.translation}
          source={request.source}
          sentence={sentence}
          bookTitle={bookTitle}
        />
      </>
    );
  }
  return (
    <>
      <Text style={styles.error}>{ERROR_MESSAGES[state.error]}</Text>
      {state.error === 'invalid_code' && (
        <CardLink label="Enter another code" onPress={onEnterCode} />
      )}
      {(state.error === 'offline' || state.error === 'unavailable') && (
        <CardLink label="Try again" onPress={retry} />
      )}
    </>
  );
}

function SaveButton(word: NewWord) {
  const styles = useStyles(makeStyles);
  const { saved, failed, toggle } = useSavedWord(word);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saved ? 'Saved. Tap to remove' : 'Save'}
        onPress={toggle}
        style={[styles.save, saved && styles.saved]}
      >
        <Text style={[styles.saveText, saved && styles.savedText]}>{saved ? 'Saved ✓' : 'Save'}</Text>
      </Pressable>
      {failed && <Text style={styles.error}>That didn't work. Try again.</Text>}
    </>
  );
}

function CardLink({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    translation: { marginTop: 4, fontSize: 19, lineHeight: 26, fontWeight: '600', color: colors.text },
    loading: { marginTop: 4, height: 26, alignSelf: 'flex-start' },
    error: { marginTop: 4, fontSize: 15, lineHeight: 22, color: colors.error },
    save: {
      marginTop: 10,
      minHeight: 44,
      paddingHorizontal: 20,
      alignSelf: 'flex-start',
      justifyContent: 'center',
      borderWidth: 1,
      borderRadius: 22,
      borderColor: colors.accent,
      backgroundColor: colors.accent,
    },
    saved: { backgroundColor: 'transparent' },
    saveText: { fontSize: 15, fontWeight: '600', color: colors.onAccent },
    savedText: { color: colors.accent },
    link: { minHeight: 44, justifyContent: 'center' },
    linkText: { fontSize: 15, fontWeight: '600', color: colors.accent },
  });
