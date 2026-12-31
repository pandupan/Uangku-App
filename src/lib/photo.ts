import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import type { LocalFile } from './api';

/** Cukup tajam untuk dibaca, tetapi beberapa kali lebih cepat terkirim daripada foto asli. */
const MAX_EDGE = 2000;

export type PhotoSource = 'camera' | 'gallery';

/** Ambil atau pilih satu foto, lalu perkecil. Hasilnya `null` bila dibatalkan. */
export async function pickPhoto(source: PhotoSource): Promise<LocalFile | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'] };
  if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    throw new Error('Izin kamera belum aktif. Nyalakan di pengaturan HP, atau pilih foto dari galeri.');
  }
  const picked = await (source === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
  const photo = picked.assets?.[0];
  if (!photo) return null;
  try {
    const { width, height, uri } = photo;
    const image = ImageManipulator.manipulate(uri);
    if (Math.max(width, height) > MAX_EDGE) image.resize(width > height ? { width: MAX_EDGE } : { height: MAX_EDGE });
    const small = await (await image.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
    return { uri: small.uri, name: 'foto.jpg', type: 'image/jpeg' };
  } catch {
    throw new Error('Fotonya tidak bisa dibuka. Pilih file gambar lain ya.');
  }
}
