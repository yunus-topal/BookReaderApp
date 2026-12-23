import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from './colors';
import { ERROR_MESSAGES, type TranslationRequest } from './translation';
import { useTranslation } from './useTranslation';

interface SelectionCardProps {
  request: TranslationRequest;
  code: string | null;
  atTop: boolean;
  onEnterCode: () => void;
  onClose: () => void;
}

export function SelectionCard({ request, code, atTop, onEnterCode, onClose }: SelectionCardProps) {
  const { state, retry } = useTranslation(request, code);

  let result;
  if (!code) {
    result = <CardLink label="Enter your access code to translate" onPress={onEnterCode} />;
  } else if (state.status === 'loading') {
    result = <ActivityIndicator color={colors.accent} style={styles.loading} />;
  } else if (state.status === 'done') {
    result = <Text style={styles.translation}>{state.translation}</Text>;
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

function CardLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    elevation: 6,
  },
  top: { top: 8 },
  bottom: { bottom: 8 },
  texts: { flex: 1, paddingVertical: 14, paddingLeft: 16 },
  original: { fontSize: 14, color: colors.subtle },
  translation: { marginTop: 4, fontSize: 19, lineHeight: 26, fontWeight: '600', color: colors.text },
  loading: { marginTop: 4, height: 26, alignSelf: 'flex-start' },
  error: { marginTop: 4, fontSize: 15, lineHeight: 22, color: colors.error },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontSize: 15, fontWeight: '600', color: colors.accent },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 16, color: colors.subtle },
});
