import type { ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Chapter } from './bookMap';
import type { Colors } from './colors';
import { useStyles } from './SettingsContext';

interface ChapterListProps {
  chapters: Chapter[];
  /** Where the list opens: the chapter being read, or -1. */
  index: number;
  /** Whether that chapter is certain enough to be marked. */
  exact: boolean;
  onSelect: (chapter: Chapter) => void;
  onClose: () => void;
  /** Shown above the chapters. */
  children?: ReactNode;
}

/** Covers the page, so that a tap next to the list closes it instead of turning the page. */
export function ChapterList({
  chapters,
  index,
  exact,
  onSelect,
  onClose,
  children,
}: ChapterListProps) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.cover}>
      <Pressable accessibilityLabel="Close chapters" onPress={onClose} style={styles.outside} />
      <View style={styles.panel}>
        {children}
        {chapters.length > 0 && <Text style={styles.heading}>Chapters</Text>}
        <FlatList
          data={chapters}
          keyExtractor={(_, i) => String(i)}
          // Unlike initialScrollIndex, this also renders the rows above, which come into view when
          // the list can't scroll that far.
          contentOffset={{ x: 0, y: ROW_HEIGHT * Math.max(index - 2, 0) }}
          initialNumToRender={Math.max(index, 0) + 15}
          getItemLayout={(_, i) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * i, index: i })}
          renderItem={({ item, index: i }) => {
            const current = exact && i === index;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                onPress={() => onSelect(item)}
                style={[styles.row, { paddingLeft: 20 + 16 * Math.min(item.depth, 3) }]}
              >
                <Text
                  style={[styles.title, current && styles.current]}
                  numberOfLines={2}
                  maxFontSizeMultiplier={1.2}
                >
                  {item.title}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>
    </View>
  );
}

const ROW_HEIGHT = 56;

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    cover: { ...StyleSheet.absoluteFill },
    outside: { flex: 1, minHeight: '20%' },
    panel: {
      flexShrink: 1,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      backgroundColor: colors.card,
    },
    heading: { paddingHorizontal: 20, paddingBottom: 8, fontSize: 13, color: colors.subtle },
    row: { height: ROW_HEIGHT, paddingRight: 20, justifyContent: 'center' },
    title: { fontSize: 16, lineHeight: 21, color: colors.text },
    current: { fontWeight: '700', color: colors.accent },
  });
