import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ACCENTS, colors } from '@/theme';
import { Field } from './fields';

/** Pilihan warna. `extra` untuk warna di luar daftar, misalnya warna logo. */
export function ColorField({ value, onChange, extra = value }: { value: string; onChange: (color: string) => void; extra?: string }) {
  const options = [...new Set([extra, value, ...Object.keys(ACCENTS)])];
  return (
    <Field label="Warna">
      <View style={styles.row}>
        {options.map((color) => (
          <Pressable
            key={color}
            testID={`color-${color.slice(1)}`}
            accessibilityRole="radio"
            accessibilityLabel={ACCENTS[color] ?? 'Warna lain'}
            accessibilityState={{ checked: color === value }}
            onPress={() => onChange(color)}
            style={[styles.swatch, { backgroundColor: color }, color === value && { borderColor: colors.cream }]}
          >
            {color === value ? <Check size={20} color={colors.ink} strokeWidth={3} /> : null}
          </Pressable>
        ))}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
});
