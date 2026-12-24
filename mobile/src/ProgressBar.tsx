import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import type { Colors } from './colors';
import { useColors, useStyles } from './SettingsContext';

interface ProgressBarProps {
  /** From 0 to 1. */
  progress: number;
  /** False until the book is open and can be moved through. */
  enabled: boolean;
  /** Names the chapter that a drag would lead to. */
  chapterAt: (fraction: number) => string | undefined;
  onJump: (fraction: number) => void;
}

/** Shows where in the book the reader is. The page changes when a drag ends, not during it. */
export function ProgressBar({ progress, enabled, chapterAt, onJump }: ProgressBarProps) {
  const styles = useStyles(makeStyles);
  const colors = useColors();
  const dragging = useRef(false);
  const [target, setTarget] = useState<number | null>(null);
  const chapter = target === null ? undefined : chapterAt(target);

  const handleChange = (fraction: number) => {
    if (dragging.current) setTarget(fraction);
    // Screen readers change the value without a drag.
    else onJump(fraction);
  };

  return (
    <View style={styles.row}>
      {target !== null && (
        <View pointerEvents="none" style={styles.preview}>
          {chapter && (
            <Text style={styles.chapter} numberOfLines={1}>
              {chapter}
            </Text>
          )}
          <Text style={styles.target}>{percent(target)}</Text>
        </View>
      )}
      <Slider
        accessibilityLabel="Place in the book"
        style={styles.slider}
        disabled={!enabled}
        step={0.001}
        value={progress}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.subtle}
        thumbTintColor={colors.accent}
        onSlidingStart={fraction => {
          dragging.current = true;
          setTarget(fraction);
        }}
        onValueChange={handleChange}
        onSlidingComplete={fraction => {
          dragging.current = false;
          setTarget(null);
          onJump(fraction);
        }}
      />
      <Text style={styles.percent}>{percent(target ?? progress)}</Text>
    </View>
  );
}

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    // The space at the sides keeps the ends of the bar clear of Android's back gesture.
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
    slider: { flex: 1, height: 40 },
    percent: { minWidth: 36, fontSize: 12, textAlign: 'right', color: colors.subtle },
    preview: {
      position: 'absolute',
      bottom: '100%',
      left: 24,
      right: 24,
      marginBottom: 8,
      paddingVertical: 10,
      paddingHorizontal: 16,
      alignItems: 'center',
      borderWidth: 1,
      borderRadius: 16,
      borderColor: colors.border,
      backgroundColor: colors.card,
      elevation: 6,
    },
    chapter: { fontSize: 15, fontWeight: '600', color: colors.text },
    target: { fontSize: 13, color: colors.subtle },
  });
