import { useMutation } from '@tanstack/react-query';
import { Mic } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { EmptyState, Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { FormScreen } from '@/components/screen';
import { T } from '@/components/text';
import { DraftReview } from '@/features/draft-review';
import { Recorder } from '@/features/recorder';
import { readTranscript, transcribeAudio, type LocalFile } from '@/lib/api';
import { countDrafts, toDrafts, type Drafts } from '@/lib/drafts';
import { errorText, useApp } from '@/lib/queries';
import { colors } from '@/theme';

const EXAMPLES = [
  'Beli kopi susu 25rb pakai Tunai dan Budi pinjam 50rb',
  'Gajian 5jt masuk BCA lalu bayar listrik 250rb',
  'Tambah dompet SeaBank saldo 500rb dan kategori Skincare',
];
const COUPLE_EXAMPLE = 'Jajan berdua masing-masing 50rb pakai GoPay';

/** Alurnya: bicara atau mengetik, dibaca di server, dicek pengguna, lalu disimpan. */
export default function VoiceScreen() {
  const [text, setText] = useState('');
  /** `null` selama belum ada ucapan yang berhasil dibaca. */
  const [drafts, setDrafts] = useState<Drafts | null>(null);
  if (!drafts) return <VoiceInput text={text} setText={setText} onRead={setDrafts} />;

  const isEmpty = countDrafts(drafts) + drafts.settlements.length === 0;
  return (
    <DraftReview drafts={drafts} onChange={setDrafts} again={(disabled) => <Button testID="voice-again-btn" label="Ulangi atau ubah kalimat" icon={Mic} disabled={disabled} onPress={() => setDrafts(null)} />}>
      <T color={colors.soft}>“{text.trim()}”</T>
      {isEmpty ? <EmptyState title="Semuanya sudah dibuang" text="Ulangi atau ubah kalimatnya untuk mencatat yang lain." /> : null}
    </DraftReview>
  );
}

function VoiceInput({ text, setText, onRead }: { text: string; setText: (text: string) => void; onRead: (drafts: Drafts) => void }) {
  const { couple } = useApp();
  const [problem, setProblem] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);

  const write = useMutation({
    mutationFn: async (transcript: string) => {
      const result = await readTranscript(transcript);
      const drafts = toDrafts(result);
      if (result.isOutOfContext || countDrafts(drafts) + drafts.settlements.length === 0) throw new Error(result.summary || 'Belum ada catatan yang terbaca. Sebutkan nominalnya ya.');
      return drafts;
    },
    onSuccess: onRead,
  });
  const listen = useMutation({
    mutationFn: async (audio: LocalFile) => (await transcribeAudio(audio)).transcript,
    onSuccess: (transcript) => {
      setText(transcript);
      write.mutate(transcript);
    },
  });
  const status = listen.isPending ? 'Mendengarkan rekamanmu' : write.isPending ? 'Menulis catatannya' : null;
  const clearProblems = () => {
    setProblem(null);
    listen.reset();
    write.reset();
  };
  const change = (value: string) => {
    setText(value);
    clearProblems();
  };

  return (
    <FormScreen
      testID="voice-screen"
      title="Cerita saja, nanti dicatatkan"
      color={colors.plum}
      dirty={text.trim() !== '' || recording}
      footer={
        <>
          <Notice text={problem ?? errorText(listen.error ?? write.error)} testID="voice-error" />
          <Button tone="primary" testID="voice-write-btn" label={status ?? 'Buat catatan'} loading={status !== null} disabled={recording || !text.trim()} onPress={() => write.mutate(text.trim())} />
          <T size={14} color={colors.soft} center>Rekaman tidak disimpan. Hasilnya kamu cek dulu.</T>
        </>
      }
    >
      <Recorder status={status} onStart={clearProblems} onProblem={setProblem} onRecordingChange={setRecording} onRecorded={(audio) => listen.mutateAsync(audio).catch(() => null)} />
      <Field label="Atau ketik di sini">
        <Input testID="voice-say-input" multiline maxLength={2000} value={text} onChangeText={change} editable={!status && !recording} placeholder="Misalnya beli kopi 25 ribu pakai Tunai" />
      </Field>
      {text ? null : (
        <View style={{ gap: 8 }}>
          <T size={14} color={colors.soft}>Contoh, ketuk untuk memakai</T>
          {(couple?.partnerId ? [COUPLE_EXAMPLE, ...EXAMPLES] : EXAMPLES).map((example) => (
            <Pressable key={example} testID="voice-example" accessibilityRole="button" disabled={recording || status !== null} onPress={() => change(example)} style={({ pressed }) => [styles.example, pressed && { opacity: 0.7 }]}>
              <T weight="semibold">“{example}”</T>
            </Pressable>
          ))}
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({ example: { backgroundColor: colors.raised, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12 } });
