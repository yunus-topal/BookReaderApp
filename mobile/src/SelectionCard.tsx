import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Colors } from './colors';
import type { TranslationRequest } from './translation';
import { useStyles } from './SettingsContext';
import { TranslationResult } from './TranslationResult';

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

  return (
    <View style={[styles.card, atTop ? styles.top : styles.bottom]}>
      <View style={styles.texts}>
        <Text style={styles.original} numberOfLines={3}>
          {request.text}
        </Text>
        <TranslationResult
          request={request}
          sentence={sentence}
          bookTitle={bookTitle}
          code={code}
          onEnterCode={onEnterCode}
        />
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
    close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    closeText: { fontSize: 16, color: colors.subtle },
  });
