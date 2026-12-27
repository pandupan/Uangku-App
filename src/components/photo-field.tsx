import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { uploadImage, type UploadFolder } from '@/lib/api';
import { errorText } from '@/lib/queries';
import { colors } from '@/theme';
import { Button, IconButton } from './button';
import { Notice } from './feedback';
import { Field } from './fields';
import { RemoteImage } from './icons';
import { T } from './text';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Pilih satu foto dari galeri lalu unggah. Mengembalikan null bila dibatalkan. */
export async function pickAndUpload(folder: UploadFolder, onStart: () => void): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  const type = asset.mimeType ?? 'image/jpeg';
  if (!ACCEPTED.includes(type)) throw new Error('Gunakan foto berformat JPG, PNG, WebP, atau GIF.');
  if (asset.fileSize && asset.fileSize > MAX_BYTES) throw new Error('Ukuran foto maksimal 5 MB.');
  onStart();
  const name = asset.fileName ?? `foto.${type.split('/')[1]}`;
  return (await uploadImage({ uri: asset.uri, name, type }, folder)).key;
}

export function usePhotoUpload(folder: UploadFolder, onDone: (key: string) => void | Promise<unknown>) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async () => {
    setError(null);
    try {
      const key = await pickAndUpload(folder, () => setUploading(true));
      if (key) await onDone(key);
    } catch (e) {
      setError(errorText(e));
    }
    setUploading(false);
  };
  return { uploading, error, start };
}

type Props = { label: string; folder: UploadFolder; value: string | null; onChange: (key: string | null) => void; onBusy: (busy: boolean) => void };

export function PhotoField({ label, folder, value, onChange, onBusy }: Props) {
  const { uploading, error, start } = usePhotoUpload(folder, onChange);
  const run = async () => {
    onBusy(true);
    await start();
    onBusy(false);
  };
  return (
    <Field label={label}>
      {value ? (
        <View style={styles.row}>
          <RemoteImage fileKey={value} label={label} style={styles.thumb} />
          <T weight="bold" size={13} style={{ flex: 1 }}>Foto siap disimpan</T>
          <IconButton icon={Trash2} label="Hapus foto" onPress={() => onChange(null)} />
        </View>
      ) : (
        <Button label={uploading ? 'Mengunggah...' : 'Unggah Foto Bukti'} icon={ImagePlus} color={colors.cream} loading={uploading} onPress={() => void run()} />
      )}
      <Notice tone="error" text={error} />
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 16, borderWidth: 2, borderColor: colors.ink, padding: 10 },
  thumb: { width: 48, height: 48, borderRadius: 10 },
});
