import { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Colors } from './colors';
import { useColors, useStyles } from './SettingsContext';
import type { BookLanguage, TranslationRequest } from './translation';
import { TranslationResult } from './TranslationResult';

const LANGUAGE_NAMES: Record<BookLanguage, string> = { de: 'German', en: 'English' };

interface TranslatorScreenProps {
  code: string | null;
  onEnterCode: () => void;
  onClose: () => void;
}

/** Translates typed words and phrases, which are saved without a sentence or a book. */
export function TranslatorScreen({ code, onEnterCode, onClose }: TranslatorScreenProps) {
  const styles = useStyles(makeStyles);
  const colors = useColors();
  const input = useRef<TextInputInstance>(null);
  const [text, setText] = useState('');
  const [source, setSource] = useState<BookLanguage>('de');
  // Set on request instead of while typing, because every translation counts toward the quota.
  const [request, setRequest] = useState<TranslationRequest | null>(null);

  const target: BookLanguage = source === 'de' ? 'en' : 'de';
  const wanted = text.trim();

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  const change = (next: string) => {
    setText(next);
    // The keyboard may report the same text again when it closes.
    if (next.trim() !== wanted) setRequest(null);
  };

  const submit = () => {
    if (!wanted) return;
    input.current?.blur();
    setRequest({ text: wanted, source });
  };

  const swap = () => {
    setSource(target);
    setRequest(null);
  };

  const clear = () => {
    change('');
    input.current?.focus();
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
        <Text style={styles.title}>Translate</Text>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${LANGUAGE_NAMES[source]} to ${LANGUAGE_NAMES[target]}. Tap to swap`}
          onPress={swap}
          style={styles.languages}
        >
          <Text style={styles.language}>{LANGUAGE_NAMES[source]}</Text>
          <Text style={styles.swap}>⇄</Text>
          <Text style={[styles.language, styles.target]}>{LANGUAGE_NAMES[target]}</Text>
        </Pressable>

        <View style={styles.field}>
          <TextInput
            ref={input}
            autoFocus
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            value={text}
            onChangeText={change}
            onSubmitEditing={submit}
            submitBehavior="blurAndSubmit"
            returnKeyType="go"
            placeholder={`Word or phrase in ${LANGUAGE_NAMES[source]}`}
            placeholderTextColor={colors.subtle}
            accessibilityLabel="Text to translate"
            style={styles.input}
          />
          {text !== '' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear the text"
              onPress={clear}
              style={styles.clear}
            >
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          )}
        </View>

        {request ? (
          <View style={styles.result}>
            <TranslationResult
              request={request}
              sentence={null}
              bookTitle={null}
              code={code}
              onEnterCode={onEnterCode}
            />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !wanted }}
            disabled={!wanted}
            onPress={submit}
            style={[styles.translate, !wanted && styles.disabled]}
          >
            <Text style={styles.translateText}>Translate</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    bar: { height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
    barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    barButtonText: { fontSize: 20, color: colors.accent },
    title: { fontSize: 20, fontWeight: '700', color: colors.text },
    content: { paddingHorizontal: 16, paddingBottom: 24 },
    languages: { minHeight: 48, flexDirection: 'row', alignItems: 'center' },
    language: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
    target: { textAlign: 'right' },
    swap: { paddingHorizontal: 16, fontSize: 22, color: colors.accent },
    field: {
      marginTop: 4,
      flexDirection: 'row',
      borderWidth: 1,
      borderRadius: 12,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    input: {
      flex: 1,
      minHeight: 96,
      maxHeight: 200,
      padding: 14,
      fontSize: 18,
      lineHeight: 26,
      textAlignVertical: 'top',
      color: colors.text,
    },
    clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    clearText: { fontSize: 16, color: colors.subtle },
    result: { marginTop: 12 },
    translate: {
      marginTop: 16,
      padding: 16,
      borderRadius: 12,
      alignItems: 'center',
      backgroundColor: colors.accent,
    },
    translateText: { fontSize: 16, fontWeight: '600', color: colors.onAccent },
    disabled: { opacity: 0.5 },
  });
