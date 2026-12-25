import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSQLiteContext } from 'expo-sqlite';
import {
  ReadiumView,
  type Locator,
  type Preferences,
  type PublicationReadyEvent,
  type ReadiumViewRef,
  type SelectionEvent,
} from 'react-native-readium';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bookUri } from './bookFiles';
import { BookMap, type Chapter } from './bookMap';
import { ChapterList } from './ChapterList';
import type { Colors } from './colors';
import { markOpened, saveDetails, savePosition, type Book } from './library';
import { ProgressBar } from './ProgressBar';
import { SelectionCard } from './SelectionCard';
import { sentenceAround } from './sentence';
import { FONT_SIZES } from './settings';
import { SettingsButton } from './SettingsButton';
import { useColors, useSettings, useStyles } from './SettingsContext';
import { SettingsPanel } from './SettingsPanel';
import { bookLanguage, type BookLanguage } from './translation';
import { useTrail } from './useTrail';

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
  const { theme, font, fontStep, scroll, showBar } = settings;

  const [title, setTitle] = useState(book.title);
  const [progress, setProgress] = useState(book.progress);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [panel, setPanel] = useState<'settings' | 'chapters' | null>(null);
  const [map, setMap] = useState<BookMap | null>(null);
  const [location, setLocation] = useState(book.location);
  const trail = useTrail(book);
  const { see } = trail;
  const [language, setLanguage] = useState<BookLanguage>('de');
  const [error, setError] = useState<string | null>(null);

  const reader = useRef<ReadiumViewRef>(null);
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
      if (panel) setPanel(null);
      else if (selected) setSelected(null);
      else onClose();
      return true;
    });
    return () => subscription.remove();
  }, [panel, selected, onClose]);

  const handleReady = useCallback(
    ({ metadata, positions, tableOfContents }: PublicationReadyEvent) => {
      setMap(new BookMap(positions, tableOfContents));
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
    (place: Locator) => {
      // Readium only counts whole positions, which would make the bar jump in short books.
      const totalProgression = map?.fractionOf(place) ?? place.locations?.totalProgression;
      const exactPlace = { ...place, locations: { ...place.locations, totalProgression } };
      setLocation(exactPlace);
      // With a panel open, it is the settings that move the page.
      if (!panel) see(exactPlace);
      setProgress(current => totalProgression ?? current);
      savePosition(db, book.id, exactPlace).catch(e =>
        console.warn('The reading position was not saved', e),
      );
    },
    [db, book.id, map, panel, see],
  );

  const goTo = (place: Locator) => {
    setPanel(null);
    setSelected(null);
    reader.current?.goTo(place);
  };

  const jumpTo = (place: Locator | undefined) => {
    if (!place) return;
    if (location) trail.leave(location, place);
    goTo(place);
  };

  const jumpBack = (place: Locator) => {
    trail.goBack(place);
    goTo(place);
  };

  const jumpToFraction = (fraction: number) => {
    setProgress(fraction);
    jumpTo(map?.locatorAt(fraction));
  };

  const jumpToChapter = (chapter: Chapter) => jumpTo(map?.locatorOf(chapter));

  const chapterTitleAt = (fraction: number) => {
    const place = map?.locatorAt(fraction);
    if (!map || !place) return undefined;
    const { index, exact } = map.chapterAt(place);
    return exact ? map.chapters[index]?.title : undefined;
  };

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

  const progressBar = (
    <ProgressBar
      progress={progress}
      enabled={map !== null}
      chapterAt={chapterTitleAt}
      onJump={jumpToFraction}
    />
  );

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
        {map && trail.previous && (
          <BackButton place={trail.previous} onPress={jumpBack} />
        )}
        {map && (map.chapters.length > 0 || !showBar) && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chapters"
            onPress={() => setPanel(shown => (shown === 'chapters' ? null : 'chapters'))}
            style={styles.barButton}
          >
            <Image
              source={require('../assets/chapters.png')}
              tintColor={colors.accent}
              style={styles.icon}
            />
          </Pressable>
        )}
        <SettingsButton
          onPress={() => setPanel(shown => (shown === 'settings' ? null : 'settings'))}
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
          ref={reader}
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
        {panel === 'settings' && <SettingsPanel onClose={() => setPanel(null)} />}
        {panel === 'chapters' && map && (
          <ChapterList
            chapters={map.chapters}
            {...(location ? map.chapterAt(location) : { index: -1, exact: false })}
            onSelect={jumpToChapter}
            onClose={() => setPanel(null)}
          >
            {!showBar && progressBar}
          </ChapterList>
        )}
      </View>

      {showBar ? (
        progressBar
      ) : (
        <Text style={styles.progress}>{Math.round(progress * 100)}%</Text>
      )}
    </View>
  );
}

interface BackButtonProps {
  place: Locator;
  onPress: (place: Locator) => void;
}

/** Undoes a jump. The percentage tells which place it leads to. */
function BackButton({ place, onPress }: BackButtonProps) {
  const styles = useStyles(makeStyles);
  const percent = Math.round((place.locations?.totalProgression ?? 0) * 100);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Back to where you were, ${percent}%`}
      onPress={() => onPress(place)}
      style={styles.back}
    >
      <Text style={styles.backText}>↩ {percent}%</Text>
    </Pressable>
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
    back: { height: 48, paddingHorizontal: 12, justifyContent: 'center' },
    backText: { fontSize: 15, fontWeight: '600', color: colors.accent },
    progress: { paddingVertical: 4, fontSize: 12, textAlign: 'center', color: colors.subtle },
    icon: { width: 24, height: 24 },
    reader: { flex: 1 },
    fill: { flex: 1 },
    error: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'center',
      padding: 24,
      backgroundColor: colors.background,
    },
    errorText: { fontSize: 16, textAlign: 'center', color: colors.text },
  });
