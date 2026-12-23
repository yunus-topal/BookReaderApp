import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Colors } from './colors';
import { checkCode, ERROR_MESSAGES, TranslationFailed } from './translation';
import { useStyles } from './SettingsContext';

interface AccessCodeDialogProps {
  onSave: (code: string) => Promise<void>;
  onClose: () => void;
}

export function AccessCodeDialog({ onSave, onClose }: AccessCodeDialogProps) {
  const styles = useStyles(makeStyles);
  const [value, setValue] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const code = value.trim();

  const save = async () => {
    setChecking(true);
    setError(null);
    try {
      await checkCode(code);
      await onSave(code);
      onClose();
    } catch (e) {
      setError(
        e instanceof TranslationFailed ? ERROR_MESSAGES[e.reason] : "The code couldn't be saved.",
      );
      setChecking(false);
    }
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <View style={styles.dialog}>
          <Text style={styles.title}>Access code</Text>
          <Text style={styles.body}>
            Translations need a code from the person who gave you this app. You enter it once.
          </Text>
          <TextInput
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            value={value}
            onChangeText={setValue}
            onSubmitEditing={() => code && !checking && save()}
            accessibilityLabel="Access code"
            style={styles.input}
          />
          {error && <Text style={styles.error}>{error}</Text>}
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.button}>
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!code || checking}
              onPress={save}
              style={[styles.button, (!code || checking) && styles.disabled]}
            >
              <Text style={styles.buttonText}>{checking ? 'Checking…' : 'Save'}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'center',
      padding: 24,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    dialog: { padding: 24, borderRadius: 20, backgroundColor: colors.card },
    title: { fontSize: 20, fontWeight: '700', color: colors.text },
    body: { marginTop: 8, fontSize: 15, lineHeight: 22, color: colors.subtle },
    input: {
      marginTop: 16,
      padding: 12,
      fontSize: 16,
      borderWidth: 1,
      borderRadius: 10,
      borderColor: colors.border,
      color: colors.text,
    },
    error: { marginTop: 8, fontSize: 14, color: colors.error },
    actions: { marginTop: 12, flexDirection: 'row', justifyContent: 'flex-end' },
    button: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' },
    buttonText: { fontSize: 16, fontWeight: '600', color: colors.accent },
    disabled: { opacity: 0.4 },
  });
