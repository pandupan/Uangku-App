import { useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, IconButton } from '@/components/button';
import { RemoteImage } from '@/components/icons';
import { goBack } from '@/components/screen';
import { T } from '@/components/text';
import { colors, GUTTER } from '@/theme';

const ZOOMS = [1, 2, 3];

export default function Attachment() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [zoom, setZoom] = useState(1);
  const frame = height - insets.top - insets.bottom - 130;
  return (
    <View style={{ flex: 1, backgroundColor: colors.ink, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: GUTTER }}>
        <T weight="display" size={20} style={{ flex: 1 }}>Foto Bukti</T>
        <IconButton icon={X} label="Tutup" color={colors.card} onPress={goBack} />
      </View>
      <ScrollView style={{ flex: 1 }}>
        <ScrollView horizontal>
          {key ? <RemoteImage fileKey={key} label="Foto bukti" contain style={{ width: width * zoom, height: frame * zoom }} /> : null}
        </ScrollView>
      </ScrollView>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, paddingTop: 10 }}>
        {ZOOMS.map((z) => <Chip key={z} label={`${z}x`} selected={z === zoom} onPress={() => setZoom(z)} />)}
      </View>
    </View>
  );
}
