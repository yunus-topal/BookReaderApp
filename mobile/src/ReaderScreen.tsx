import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ReadiumView, type Preferences, type SelectionEvent } from 'react-native-readium';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Book } from './books';
import { colors } from './colors';
import { SelectionCard } from './SelectionCard';
import { sentenceAround } from './sentence';
import { bookLanguage, type BookLanguage } from './translation';

const FONT_SIZES = [0.85, 1, 1.15, 1.3, 1.5, 1.75];

// Replaces Android's crowded default menu. The card opens by itself, so Copy is all it needs.
const SELECTION_ACTIONS = [{ id: 'copy', label: 'Copy' }];

interface Selected {
  text: string;
  context: string;
  sentence: string;
  cardAtTop: boolean;
}

interface ReaderScreenProps {
  book: Book;
  code: string | null;
  onEnterCode: () => void;
  onClose: () => void;
}

export function ReaderScreen({ book, code, onEnterCode, onClose }: ReaderScreenProps) {
  const insets = useSafeAreaInsets();
  const [scroll, setScroll] = useState(false);
  const [fontStep, setFontStep] = useState(1);
  const [progress, setProgress] = useState<number | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [language, setLanguage] = useState<BookLanguage>('de');
  const [error, setError] = useState<string | null>(null);

  const readerHeight = useRef(0);
  const lastTouchY = useRef(0);

  const file = useMemo(() => ({ url: book.uri }), [book.uri]);
  const preferences = useMemo<Preferences>(
    () => ({ scroll, fontSize: FONT_SIZES[fontStep], theme: 'light' }),
    [scroll, fontStep],
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selected) setSelected(null);
      else onClose();
      return true;
    });
    return () => subscription.remove();
  }, [selected, onClose]);

  const handleSelection = useCallback(({ selectedText, locator }: SelectionEvent) => {
    const text = selectedText?.trim();
    const { before = '', after = '' } = locator?.text ?? {};
    setSelected(previous => {
      if (!text) return null;
      // The card stays put while the handles are dragged, and opens away from the finger
      // so that it never covers the word being looked up.
      const cardAtTop = previous?.cardAtTop ?? lastTouchY.current > readerHeight.current / 2;
      return {
        text,
        context: before + selectedText + after,
        sentence: sentenceAround(before, text, after),
        cardAtTop,
      };
    });
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.bar}>
        <BarButton label="‹" name="Back to start" onPress={onClose} />
        <Text style={styles.title} numberOfLines={1}>
          {book.title}
        </Text>
        <BarButton
          label="A−"
          name="Smaller text"
          disabled={fontStep === 0}
          onPress={() => setFontStep(step => step - 1)}
        />
        <BarButton
          label="A+"
          name="Larger text"
          disabled={fontStep === FONT_SIZES.length - 1}
          onPress={() => setFontStep(step => step + 1)}
        />
        <BarButton
          label={scroll ? 'Pages' : 'Scroll'}
          name={scroll ? 'Switch to pages' : 'Switch to scrolling'}
          onPress={() => setScroll(on => !on)}
        />
      </View>

      <View
        style={styles.reader}
        onLayout={event => {
          readerHeight.current = event.nativeEvent.layout.height;
        }}
        onTouchStart={event => {
          lastTouchY.current = event.nativeEvent.pageY - insets.top - BAR_HEIGHT;
        }}
      >
        <ReadiumView
          style={styles.fill}
          file={file}
          preferences={preferences}
          selectionActions={SELECTION_ACTIONS}
          onPublicationReady={event => setLanguage(bookLanguage(event.metadata.language))}
          onSelectionChange={handleSelection}
          onSelectionAction={event => void Clipboard.setStringAsync(event.selectedText)}
          onLocationChange={locator => setProgress(locator.locations?.totalProgression ?? null)}
          onPublicationError={event => setError(event.message ?? 'The book could not be opened.')}
        />
        {selected && (
          <SelectionCard
            request={{ text: selected.text, context: selected.context, source: language }}
            sentence={selected.sentence}
            bookTitle={book.title}
            code={code}
            atTop={selected.cardAtTop}
            onEnterCode={onEnterCode}
            onClose={() => setSelected(null)}
          />
        )}
        {error && (
          <View style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>

      <Text style={styles.progress}>
        {progress === null ? ' ' : `${Math.round(progress * 100)}%`}
      </Text>
    </View>
  );
}

interface BarButtonProps {
  label: string;
  name: string;
  disabled?: boolean;
  onPress: () => void;
}

function BarButton({ label, name, disabled, onPress }: BarButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      disabled={disabled}
      onPress={onPress}
      style={[styles.barButton, disabled && styles.disabled]}
    >
      <Text style={styles.barButtonText}>{label}</Text>
    </Pressable>
  );
}

const BAR_HEIGHT = 48;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  bar: { height: BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  title: { flex: 1, fontSize: 14, color: colors.subtle },
  barButton: { minWidth: 48, height: 48, paddingHorizontal: 10, justifyContent: 'center' },
  barButtonText: { fontSize: 16, textAlign: 'center', color: colors.accent },
  disabled: { opacity: 0.3 },
  reader: { flex: 1 },
  fill: { flex: 1 },
  progress: { paddingVertical: 4, fontSize: 12, textAlign: 'center', color: colors.subtle },
  error: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },
  errorText: { fontSize: 16, textAlign: 'center', color: colors.text },
});
