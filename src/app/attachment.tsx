import { useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChipGroup, IconButton } from '@/components/button';
import { Notice } from '@/components/feedback';
import { RemoteImage } from '@/components/icons';
import { goBack } from '@/components/screen';
import { T } from '@/components/text';
import { colors, GUTTER } from '@/theme';

const ZOOMS = ['1', '2', '3'].map((value) => ({ value, label: `${value}x` }));

/** Foto struk atau bukti bayar sepenuh layar. */
export default function AttachmentScreen() {
  const { key, title = 'Foto' } = useLocalSearchParams<{ key: string; title?: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [zoom, setZoom] = useState('1');
  const [failed, setFailed] = useState(!key);
  const frame = height - insets.top - insets.bottom - 144;
  return (
    <View style={{ flex: 1, backgroundColor: colors.ink, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View style={styles.header}>
        <T weight="display" size={20} style={{ flex: 1 }}>{title}</T>
        <IconButton icon={X} label="Tutup" onPress={goBack} testID="attachment-close" />
      </View>
      {failed ? <View style={{ paddingHorizontal: GUTTER }}><Notice text="Fotonya belum bisa dibuka. Cek koneksimu, lalu buka lagi." testID="attachment-error" /></View> : null}
      <ScrollView style={{ flex: 1 }}>
        <ScrollView horizontal>
          {failed ? null : <RemoteImage fileKey={key} label={title} contain onError={() => setFailed(true)} style={{ width: width * Number(zoom), height: frame * Number(zoom) }} />}
        </ScrollView>
      </ScrollView>
      <View style={{ alignSelf: 'center', paddingVertical: 12 }}><ChipGroup options={ZOOMS} value={zoom} onChange={setZoom} /></View>
    </View>
  );
}

const styles = StyleSheet.create({ header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: GUTTER } });
