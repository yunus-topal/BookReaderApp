import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSQLiteContext } from 'expo-sqlite';
import {
  ReadiumView,
  type Locator,
  type Preferences,
  type PublicationReadyEvent,
  type SelectionEvent,
} from 'react-native-readium';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bookUri } from './bookFiles';
import type { Colors } from './colors';
import { markOpened, saveDetails, savePosition, type Book } from './library';
import { SelectionCard } from './SelectionCard';
import { sentenceAround } from './sentence';
import { FONT_SIZES } from './settings';
import { useColors, useSettings, useStyles } from './SettingsContext';
import { SettingsPanel } from './SettingsPanel';
import { bookLanguage, type BookLanguage } from './translation';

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
  const styles = useStyles(makeStyles);
  const colors = useColors();
  const db = useSQLiteContext();
  const { settings } = useSettings();
  const { theme, font, fontStep, scroll } = settings;

  const [title, setTitle] = useState(book.title);
  const [progress, setProgress] = useState(book.progress);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [showingSettings, setShowingSettings] = useState(false);
  const [language, setLanguage] = useState<BookLanguage>('de');
  const [error, setError] = useState<string | null>(null);

  const readerHeight = useRef(0);
  const lastTouchY = useRef(0);

  const file = useMemo(
    () => ({ url: bookUri(book), initialLocation: book.location ?? undefined }),
    [book],
  );
  const preferences = useMemo<Preferences>(
    () => ({
      scroll,
      theme,
      fontSize: FONT_SIZES[fontStep],
      fontFamily: font === 'book' ? undefined : font,
      backgroundColor: colors.background,
      textColor: colors.text,
    }),
    [scroll, theme, fontStep, font, colors],
  );

  useEffect(() => {
    markOpened(db, book.id).catch(e => console.warn('The book was not marked as opened', e));
  }, [db, book.id]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showingSettings) setShowingSettings(false);
      else if (selected) setSelected(null);
      else onClose();
      return true;
    });
    return () => subscription.remove();
  }, [showingSettings, selected, onClose]);

  const handleReady = useCallback(
    ({ metadata }: PublicationReadyEvent) => {
      setLanguage(bookLanguage(metadata.language));
      const bookTitle = metadata.title?.trim() || book.title;
      const author = metadata.author?.map(({ name }) => name).join(', ') || null;
      setTitle(bookTitle);
      saveDetails(db, book.id, bookTitle, author).catch(e =>
        console.warn("The book's details were not saved", e),
      );
    },
    [db, book],
  );

  const handleLocation = useCallback(
    (location: Locator) => {
      setProgress(current => location.locations?.totalProgression ?? current);
      savePosition(db, book.id, location).catch(e =>
        console.warn('The reading position was not saved', e),
      );
    },
    [db, book.id],
  );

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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to your books"
          onPress={onClose}
          style={styles.barButton}
        >
          <Text style={styles.barButtonText}>‹</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reading settings"
          onPress={() => setShowingSettings(showing => !showing)}
          style={styles.barButton}
        >
          <Text style={styles.barButtonText}>Aa</Text>
        </Pressable>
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
          onPublicationReady={handleReady}
          onLocationChange={handleLocation}
          onSelectionChange={handleSelection}
          onSelectionAction={event => void Clipboard.setStringAsync(event.selectedText)}
          onPublicationError={event => setError(event.message ?? 'The book could not be opened.')}
        />
        {selected && (
          <SelectionCard
            request={{ text: selected.text, context: selected.context, source: language }}
            sentence={selected.sentence}
            bookTitle={title}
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
        {showingSettings && <SettingsPanel onClose={() => setShowingSettings(false)} />}
      </View>

      <Text style={styles.progress}>{Math.round(progress * 100)}%</Text>
    </View>
  );
}

const BAR_HEIGHT = 48;

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    bar: { height: BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
    title: { flex: 1, fontSize: 14, color: colors.subtle },
    barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    barButtonText: { fontSize: 18, color: colors.accent },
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
