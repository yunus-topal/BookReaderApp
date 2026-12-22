import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from './colors';

interface SelectionCardProps {
  text: string;
  atTop: boolean;
  onClose: () => void;
}

export function SelectionCard({ text, atTop, onClose }: SelectionCardProps) {
  return (
    <View style={[styles.card, atTop ? styles.top : styles.bottom]}>
      <View style={styles.texts}>
        <Text style={styles.selected} numberOfLines={4}>
          {text}
        </Text>
        <Text style={styles.note}>The translation will appear here in step 2.</Text>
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
  texts: { flex: 1, paddingVertical: 16, paddingLeft: 16 },
  selected: { fontSize: 20, fontWeight: '600', color: colors.text },
  note: { marginTop: 6, fontSize: 14, color: colors.subtle },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 16, color: colors.subtle },
});
