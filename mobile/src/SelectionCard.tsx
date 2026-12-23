import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Colors } from './colors';
import type { NewWord } from './savedWords';
import { ERROR_MESSAGES, type TranslationRequest } from './translation';
import { useSavedWord } from './useSavedWord';
import { useTranslation } from './useTranslation';
import { useColors, useStyles } from './SettingsContext';

interface SelectionCardProps {
  request: TranslationRequest;
  sentence: string;
  bookTitle: string;
  code: string | null;
  atTop: boolean;
  onEnterCode: () => void;
  onClose: () => void;
}

export function SelectionCard({
  request,
  sentence,
  bookTitle,
  code,
  atTop,
  onEnterCode,
  onClose,
}: SelectionCardProps) {
  const styles = useStyles(makeStyles);
  const colors = useColors();
  const { state, retry } = useTranslation(request, code);

  let result;
  if (!code) {
    result = <CardLink label="Enter your access code to translate" onPress={onEnterCode} />;
  } else if (state.status === 'loading') {
    result = <ActivityIndicator color={colors.accent} style={styles.loading} />;
  } else if (state.status === 'done') {
    result = (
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
  } else {
    result = (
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

  return (
    <View style={[styles.card, atTop ? styles.top : styles.bottom]}>
      <View style={styles.texts}>
        <Text style={styles.original} numberOfLines={3}>
          {request.text}
        </Text>
        {result}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        style={styles.close}
      >
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
    </View>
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
    card: {
      position: 'absolute',
      left: 12,
      right: 12,
      flexDirection: 'row',
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      elevation: 6,
    },
    top: { top: 8 },
    bottom: { bottom: 8 },
    texts: { flex: 1, paddingVertical: 14, paddingLeft: 16 },
    original: { fontSize: 14, color: colors.subtle },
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
    close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    closeText: { fontSize: 16, color: colors.subtle },
  });
