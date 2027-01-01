import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Berkas JSON kecil di dalam ruang privat aplikasi. `cache` untuk data yang boleh hilang dan
 * tidak boleh ikut cadangan Android.
 */
export function jsonFile<T>(name: string, place: 'document' | 'cache') {
  const file = Platform.OS === 'web' ? null : new File(Paths[place], `${name}.json`);
  return {
    read(): T | null {
      try {
        const text = file ? (file.exists ? file.textSync() : null) : localStorage.getItem(name);
        return text ? (JSON.parse(text) as T) : null;
      } catch {
        return null;
      }
    },
    write(value: T) {
      const text = JSON.stringify(value);
      if (!file) return localStorage.setItem(name, text);
      try {
        file.write(text);
      } catch {
        // Penyimpanan penuh: aplikasi tetap jalan, hanya tidak ingat.
      }
    },
    remove() {
      if (!file) return localStorage.removeItem(name);
      if (file.exists) file.delete();
    },
  };
}
