import { useMutation } from '@tanstack/react-query';
import { Camera, ImagePlus, Trash2 } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';

import { uploadImage, type UploadFolder } from '@/lib/api';
import { open } from '@/lib/nav';
import { pickPhoto, type PhotoSource } from '@/lib/photo';
import { errorText } from '@/lib/queries';
import { colors } from '@/theme';
import { Button, ButtonRow, IconButton } from './button';
import { Notice } from './feedback';
import { Field } from './fields';
import { RemoteImage } from './icons';
import { T } from './text';

/** Pilih foto lalu langsung unggah. `onDone` menerima kunci berkasnya. */
export function useUpload(folder: UploadFolder, onDone: (key: string) => void) {
  return useMutation({
    mutationFn: async (source: PhotoSource) => {
      const photo = await pickPhoto(source);
      return photo && (await uploadImage(photo, folder)).key;
    },
    onSuccess: (key) => key && onDone(key),
  });
}

type Props = {
  label: string;
  folder: UploadFolder;
  value: string | null;
  onChange: (key: string | null) => void;
  /** Supaya tombol simpan menunggu sampai foto selesai diunggah. */
  onBusy: (busy: boolean) => void;
  testID: string;
};

/** Lampiran foto opsional. Fotonya langsung diunggah, formulirnya hanya menyimpan kuncinya. */
export function PhotoField({ label, folder, value, onChange, onBusy, testID }: Props) {
  const upload = useUpload(folder, onChange);
  const { isPending } = upload;
  useEffect(() => {
    onBusy(isPending);
    return () => onBusy(false);
  }, [isPending, onBusy]);
  return (
    <Field label={label}>
      {value ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable accessibilityRole="button" onPress={() => open({ pathname: '/attachment', params: { key: value, title: label } })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <RemoteImage fileKey={value} style={{ width: 56, height: 56, borderRadius: 12 }} />
            <T weight="bold" color={colors.yellow}>Foto terlampir</T>
          </Pressable>
          <IconButton testID={`${testID}-remove`} icon={Trash2} label="Hapus foto" onPress={() => onChange(null)} />
        </View>
      ) : isPending ? (
        <Button label="Mengunggah foto" loading onPress={() => {}} />
      ) : (
        <ButtonRow>
          <Button fill testID={`${testID}-camera`} label="Kamera" icon={Camera} onPress={() => upload.mutate('camera')} />
          <Button fill testID={`${testID}-gallery`} label="Galeri" icon={ImagePlus} onPress={() => upload.mutate('gallery')} />
        </ButtonRow>
      )}
      <Notice text={errorText(upload.error)} />
    </Field>
  );
}
