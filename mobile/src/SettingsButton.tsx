import { Image, Pressable, StyleSheet } from 'react-native';
import { useColors } from './SettingsContext';

export function SettingsButton({ onPress }: { onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Reading settings"
      onPress={onPress}
      style={styles.button}
    >
      <Image source={require('../assets/gear.png')} tintColor={colors.accent} style={styles.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 24, height: 24 },
});
