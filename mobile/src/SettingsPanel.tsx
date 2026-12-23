import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Colors } from './colors';
import { FONT_SIZES, FONTS, THEMES, type Settings } from './settings';
import { useSettings, useStyles } from './SettingsContext';

const THEME_NAMES: Record<Settings['theme'], string> = {
  light: 'Light',
  sepia: 'Sepia',
  dark: 'Dark',
};
const FONT_NAMES: Record<Settings['font'], string> = {
  book: "Book's own",
  serif: 'Serif',
  'sans-serif': 'Sans serif',
};

/** Covers the reader, so that a tap next to the panel closes it instead of turning the page. */
export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const styles = useStyles(makeStyles);
  const { settings, updateSettings } = useSettings();
  const { theme, font, fontStep, scroll } = settings;

  return (
    <View style={styles.cover}>
      <Pressable accessibilityLabel="Close settings" onPress={onClose} style={styles.outside} />
      <View style={styles.panel}>
        <Row label="Text size">
          <Choice
            label="A−"
            name="Smaller text"
            disabled={fontStep === 0}
            onPress={() => updateSettings({ fontStep: fontStep - 1 })}
          />
          <Choice
            label="A+"
            name="Larger text"
            disabled={fontStep === FONT_SIZES.length - 1}
            onPress={() => updateSettings({ fontStep: fontStep + 1 })}
          />
        </Row>
        <Row label="Font">
          {FONTS.map(option => (
            <Choice
              key={option}
              label={FONT_NAMES[option]}
              selected={option === font}
              onPress={() => updateSettings({ font: option })}
            />
          ))}
        </Row>
        <Row label="Theme">
          {THEMES.map(option => (
            <Choice
              key={option}
              label={THEME_NAMES[option]}
              selected={option === theme}
              onPress={() => updateSettings({ theme: option })}
            />
          ))}
        </Row>
        <Row label="Reading">
          <Choice
            label="Pages"
            selected={!scroll}
            onPress={() => updateSettings({ scroll: false })}
          />
          <Choice
            label="Scroll"
            selected={scroll}
            onPress={() => updateSettings({ scroll: true })}
          />
        </Row>
      </View>
    </View>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>{children}</View>
    </View>
  );
}

interface ChoiceProps {
  label: string;
  name?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

function Choice({ label, name = label, selected, disabled, onPress }: ChoiceProps) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.choice, selected && styles.selected, disabled && styles.disabled]}
    >
      <Text style={[styles.choiceText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    cover: { ...StyleSheet.absoluteFill },
    outside: { flex: 1 },
    panel: {
      padding: 16,
      gap: 14,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      backgroundColor: colors.card,
    },
    row: { gap: 6 },
    label: { fontSize: 13, color: colors.subtle },
    choices: { flexDirection: 'row', gap: 8 },
    choice: {
      flex: 1,
      minHeight: 44,
      paddingHorizontal: 6,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderRadius: 10,
      borderColor: colors.border,
    },
    choiceText: { fontSize: 15, color: colors.text },
    selected: { borderColor: colors.accent, backgroundColor: colors.accent },
    selectedText: { fontWeight: '600', color: colors.onAccent },
    disabled: { opacity: 0.3 },
  });
