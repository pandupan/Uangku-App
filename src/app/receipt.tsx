import { useMutation } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Camera, ImagePlus, RefreshCw } from 'lucide-react-native';
import { useState } from 'react';

import { Button } from '@/components/button';
import { EmptyState, Notice } from '@/components/feedback';
import { FormScreen } from '@/components/screen';
import { T } from '@/components/text';
import { DraftReview } from '@/features/draft-review';
import { scanReceipt, type LocalFile } from '@/lib/api';
import { toDrafts, type Drafts } from '@/lib/drafts';
import { currentMonth, monthLabel, today } from '@/lib/format';
import { pickPhoto, type PhotoSource } from '@/lib/photo';
import { errorText } from '@/lib/queries';
import { colors } from '@/theme';

/** Alurnya: foto struk, dibaca di server, dicek pengguna, lalu disimpan. Fotonya sendiri tidak disimpan. */
export default function ReceiptScreen() {
  const [photo, setPhoto] = useState<LocalFile | null>(null);
  const [drafts, setDrafts] = useState<Drafts | null>(null);
  const read = useMutation({
    mutationFn: async (file: LocalFile) => {
      const result = await scanReceipt(file);
      const found = toDrafts(result);
      if (found.notes.length === 0) throw new Error(result.summary || 'Nominalnya belum terbaca. Pastikan fotonya terang, tidak buram, dan totalnya terlihat.');
      return found;
    },
    onSuccess: setDrafts,
  });
  const pick = useMutation({
    mutationFn: pickPhoto,
    onSuccess: (file) => {
      if (!file) return;
      setPhoto(file);
      read.mutate(file);
    },
  });
  const restart = () => {
    setPhoto(null);
    setDrafts(null);
    read.reset();
  };
  const preview = (height: number) => photo && <Image source={{ uri: photo.uri }} accessibilityLabel="Struk yang kamu pilih" contentFit="contain" style={{ height, borderRadius: 16 }} />;

  if (drafts) {
    return (
      <DraftReview drafts={drafts} onChange={setDrafts} again={(disabled) => <Button testID="receipt-retake-btn" label="Ganti foto" icon={Camera} disabled={disabled} onPress={restart} />}>
        {preview(160)}
        <OtherMonthNotice drafts={drafts} onChange={setDrafts} />
        {drafts.notes.length === 0 ? <EmptyState title="Semuanya sudah dibuang" text="Ganti fotonya untuk mencatat yang lain." /> : null}
      </DraftReview>
    );
  }
  const source = (from: PhotoSource) => () => pick.mutate(from);
  return (
    <FormScreen
      testID="receipt-screen"
      title="Foto struk"
      footer={
        <>
          <Notice text={errorText(pick.error ?? read.error)} testID="receipt-error" />
          {photo ? (
            <>
              {read.isError ? <Button tone="primary" testID="receipt-scan-btn" label="Coba baca lagi" icon={RefreshCw} onPress={() => read.mutate(photo)} /> : null}
              {read.isPending ? null : <Button testID="receipt-retake-btn" label="Ganti foto" onPress={restart} />}
            </>
          ) : (
            <>
              <Button tone="primary" testID="receipt-camera-btn" label="Foto sekarang" icon={Camera} disabled={pick.isPending} onPress={source('camera')} />
              <Button testID="receipt-pick-btn" label="Pilih dari galeri" icon={ImagePlus} disabled={pick.isPending} onPress={source('gallery')} />
            </>
          )}
        </>
      }
    >
      {photo ? preview(380) : <T color={colors.soft}>Struk belanja, nota, atau bukti bayar. Fotonya hanya dibaca, tidak disimpan.</T>}
      {read.isPending ? <T weight="bold" center accessibilityLiveRegion="polite" testID="receipt-loading">Membaca struk, tunggu sebentar</T> : null}
    </FormScreen>
  );
}

/** Struk lama masuk ke bulannya sendiri, dan itu sering tidak disadari. */
function OtherMonthNotice({ drafts, onChange }: { drafts: Drafts; onChange: (drafts: Drafts) => void }) {
  const isOther = (date: string) => date.slice(0, 7) !== currentMonth();
  const months = [...new Set(drafts.notes.map(({ form }) => form.date).filter(isOther).map((date) => monthLabel(date.slice(0, 7))))];
  if (months.length === 0) return null;
  const useToday = () => onChange({ ...drafts, notes: drafts.notes.map((note) => (isOther(note.form.date) ? { ...note, form: { ...note.form, date: today() } } : note)) });
  return (
    <>
      <Notice tone="info" testID="receipt-other-month-notice" text={`Tanggal di struk: ${months.join(', ')}. Catatannya masuk ke bulan itu.`} />
      <Button testID="receipt-set-today-btn" label="Pakai hari ini" onPress={useToday} />
    </>
  );
}
