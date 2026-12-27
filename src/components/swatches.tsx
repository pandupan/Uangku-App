import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ACCENTS, colors } from '@/theme';

export function Swatches({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <View style={styles.row}>
      {ACCENTS.map((color, i) => (
        <Pressable
          key={color}
          accessibilityRole="radio"
          accessibilityLabel={`Warna ${i + 1}`}
          accessibilityState={{ checked: color === value }}
          onPress={() => onChange(color)}
          style={[styles.swatch, { backgroundColor: color }, color === value && { borderColor: colors.white }]}
        >
          {color === value ? <Check size={20} color={colors.ink} strokeWidth={3} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 46, height: 46, borderRadius: 16, borderWidth: 2.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
