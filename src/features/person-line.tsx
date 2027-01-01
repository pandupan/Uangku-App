import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/icons';
import { T } from '@/components/text';
import { colors } from '@/theme';

type Props = { name: string; /** Pengganti nama, bila namanya sudah tertulis di judul. */ title?: string; image?: string | null; note?: string | null; noteColor?: string; children?: ReactNode; testID?: string };

/** Foto, nama, dan satu baris keterangan. `children` berisi tombol di sebelah kanan. */
export function PersonLine({ name, title = name, image, note, noteColor = colors.muted, children, testID }: Props) {
  return (
    <View style={styles.row} testID={testID}>
      <Avatar name={name} image={image} />
      <View style={styles.text}>
        <T weight="bold" money>{title}</T>
        {note ? <T size={14} color={noteColor} money>{note}</T> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 8, minHeight: 60, paddingVertical: 6 },
  text: { flexGrow: 1, flexShrink: 1, flexBasis: 120 },
});
