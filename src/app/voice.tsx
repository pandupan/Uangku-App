import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState, type RecordingOptions } from 'expo-audio';
import { File } from 'expo-file-system';
import { Mic, NotebookPen, Pencil, Square, Trash2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { TypeBadge } from '@/components/badges';
import { Button, IconButton } from '@/components/button';
import { Card } from '@/components/card';
import { Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { FormScreen, goBack } from '@/components/screen';
import { T } from '@/components/text';
import { TransactionFields } from '@/features/transaction-fields';
import { api, transcribeAudio } from '@/lib/api';
import { formatDate, formatDuration, parseAmount, rupiah, today } from '@/lib/format';
import { errorText, useActiveCouple, useCategories, useSave, useUsableWallets } from '@/lib/queries';
import { buildPayload, formFromDraft, validateForm, type FormContext, type TransactionForm } from '@/lib/transaction';
import type { Category, VoiceDraft } from '@/lib/types';
import { colors, sticker } from '@/theme';

const EXAMPLES = [
  'Jajan berdua masing-masing 50rb pakai GoPay',
  'Beli kopi susu 25rb pakai Tunai dan Budi pinjam 50rb',
  'Gajian 5jt masuk BCA lalu bayar listrik 250rb',
];
const MAX_SECONDS = 180;
/** Suara cukup mono; berkas jadi kecil dan cepat terkirim. */
const RECORDING: RecordingOptions = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000 };

type Phase = 'idle' | 'transcribing' | 'drafting';
type Draft = { id: string; form: TransactionForm };

export default function Voice() {
  const wallets = useUsableWallets();
  const couple = useActiveCouple();
  const categories = useCategories();
  const context: FormContext = { couple, wallets };
  const [phase, setPhase] = useState<Phase>('idle');
  const [transcript, setTranscript] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const makeDrafts = async (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return setError('Rekam suara atau tulis catatan transaksi dulu.');
    setError(null);
    setPhase('drafting');
    try {
      const result = await api.post<{ drafts: VoiceDraft[] }>('/api/voice/categorize', { transcript: cleaned, clientDate: today() });
      setDrafts(result.drafts.map((d) => ({ id: d.tempId, form: formFromDraft(d, wallets, couple) })));
      setEditing(null);
      if (result.drafts.length === 0) setError('Belum ada transaksi yang terbaca. Sebutkan nominalnya lalu coba lagi.');
    } catch (e) {
      setError(errorText(e));
    }
    setPhase('idle');
  };

  const onRecorded = async (uri: string) => {
    setError(null);
    setPhase('transcribing');
    const file = Platform.OS === 'web' ? { name: 'catatan-suara.webm', type: 'audio/webm' } : { name: 'catatan-suara.m4a', type: 'audio/mp4' };
    let text = '';
    try {
      text = (await transcribeAudio({ uri, ...file })).transcript;
      setTranscript(text);
    } catch (e) {
      setError(errorText(e));
    } finally {
      if (Platform.OS !== 'web') discard(uri);
    }
    setPhase('idle');
    if (text) await makeDrafts(text);
  };

  const save = useSave((items: Draft[]) => api.post('/api/transactions', { items: items.map((d) => buildPayload(d.form, context)) }));
  const submit = () => {
    for (const draft of drafts) {
      const problem = validateForm(draft.form, context);
      if (problem) {
        setEditing(draft.id);
        return setError(`${draft.form.description || 'Catatan'}: ${problem}`);
      }
    }
    setError(null);
    save.mutate(drafts, { onSuccess: goBack });
  };
  const change = (id: string, form: TransactionForm) => setDrafts((all) => all.map((d) => (d.id === id ? { ...d, form } : d)));
  const busy = phase !== 'idle';

  return (
    <FormScreen
      title="Catat Pakai Suara"
      text="Cek hasilnya dulu sebelum disimpan"
      footer={
        <>
          <Notice tone="error" text={error ?? errorText(save.error)} />
          {drafts.length ? (
            <>
              <T size={12} color={colors.muted} center>Saldo belum berubah sebelum kamu simpan.</T>
              <Button testID="voice-save" label={`Simpan Semua (${drafts.length})`} color={colors.mint} loading={save.isPending} disabled={busy} onPress={submit} />
            </>
          ) : (
            <Button testID="voice-draft" label="Buat Draf Catatan" icon={NotebookPen} loading={phase === 'drafting'} disabled={busy || !transcript.trim()} onPress={() => void makeDrafts(transcript)} />
          )}
        </>
      }
    >
      <Recorder phase={phase} onRecorded={(uri) => void onRecorded(uri)} onProblem={setError} />
      <Field label="Catatan (bisa diketik atau diedit)">
        <Input testID="voice-text" multiline value={transcript} onChangeText={setTranscript} placeholder="Mis. beli kopi susu 25rb pakai Tunai" editable={!busy} />
      </Field>

      {drafts.length ? (
        <View style={{ gap: 12 }}>
          <View style={styles.row}>
            <T weight="display" size={19} style={{ flex: 1 }}>Cek Draf Catatan</T>
            <Button compact label="Buat Ulang" color={colors.cream} disabled={busy || !transcript.trim()} loading={phase === 'drafting'} onPress={() => void makeDrafts(transcript)} />
          </View>
          {drafts.map((d) => (
            <DraftCard
              key={d.id}
              form={d.form}
              open={editing === d.id}
              context={context}
              categories={categories}
              onToggle={() => setEditing(editing === d.id ? null : d.id)}
              onChange={(form) => change(d.id, form)}
              onRemove={() => setDrafts((all) => all.filter((x) => x.id !== d.id))}
            />
          ))}
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <T weight="bold" size={13} color={colors.muted}>Contoh, ketuk untuk memakai</T>
          {EXAMPLES.map((text) => (
            <Pressable key={text} accessibilityRole="button" disabled={busy} onPress={() => setTranscript(text)} style={styles.example}>
              <T size={13.5}>“{text}”</T>
            </Pressable>
          ))}
          <T size={12} color={colors.muted}>Rekaman hanya dipakai untuk menulis catatan ini dan tidak disimpan.</T>
        </View>
      )}
    </FormScreen>
  );
}

function discard(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // Berkas sementara di cache; Android membersihkannya sendiri bila gagal dihapus.
  }
}

function Recorder({ phase, onRecorded, onProblem }: { phase: Phase; onRecorded: (uri: string) => void; onProblem: (text: string | null) => void }) {
  const recorder = useAudioRecorder(RECORDING);
  const { isRecording, durationMillis } = useAudioRecorderState(recorder, 250);
  const [starting, setStarting] = useState(false);
  const stopping = useRef(false);
  const seconds = Math.floor(durationMillis / 1000);

  const start = async () => {
    onProblem(null);
    setStarting(true);
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        onProblem(permission.canAskAgain ? 'Izin mikrofon belum diberikan. Kamu tetap bisa mengetik catatan.' : 'Izin mikrofon ditolak. Aktifkan lewat Setelan Android, atau ketik catatan.');
      } else {
        await setAudioModeAsync({ allowsRecording: true });
        await recorder.prepareToRecordAsync();
        recorder.record();
        stopping.current = false;
      }
    } catch {
      onProblem('Mikrofon belum bisa dipakai. Coba lagi atau ketik catatan.');
    }
    setStarting(false);
  };
  const stop = async () => {
    if (stopping.current) return;
    stopping.current = true;
    await recorder.stop();
    if (recorder.uri) onRecorded(recorder.uri);
    else onProblem('Rekaman kosong. Coba rekam lagi.');
  };
  useEffect(() => {
    if (isRecording && seconds >= MAX_SECONDS) void stop();
  });

  const busy = phase !== 'idle' || starting;
  const status = phase === 'transcribing' ? 'Mendengarkan rekamanmu...' : phase === 'drafting' ? 'Menyiapkan draf catatan...' : isRecording ? formatDuration(seconds) : 'Ketuk untuk merekam';
  return (
    <Card color={colors.plum} pattern="dots" style={styles.recorder}>
      <View style={styles.micArea}>
        {isRecording ? <Pulse /> : null}
        <Pressable
          testID="voice-record"
          accessibilityRole="button"
          accessibilityLabel={isRecording ? 'Berhenti merekam' : 'Rekam suara'}
          disabled={busy}
          onPress={() => void (isRecording ? stop() : start())}
          style={[sticker.md, styles.mic, { backgroundColor: isRecording ? colors.cream : colors.orange }]}
        >
          {busy ? <ActivityIndicator color={colors.ink} /> : isRecording ? <Square size={30} color={colors.ink} fill={colors.ink} /> : <Mic size={36} color={colors.ink} strokeWidth={2.4} />}
        </Pressable>
      </View>
      <T weight="display" size={isRecording ? 26 : 18} money center accessibilityLiveRegion="polite">{status}</T>
      <T size={13} color={colors.soft} center>{isRecording ? 'Ketuk kotak untuk selesai' : 'Bisa sebut beberapa transaksi sekaligus'}</T>
    </Card>
  );
}

function Pulse() {
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.set(withRepeat(withTiming(1, { duration: 1100 }), -1, false));
    return () => cancelAnimation(grow);
  }, [grow]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - grow.get()), transform: [{ scale: 1 + grow.get() * 0.45 }] }));
  return <Animated.View style={[styles.pulse, ring]} />;
}

type DraftProps = {
  form: TransactionForm;
  open: boolean;
  context: FormContext;
  categories: Category[];
  onToggle: () => void;
  onChange: (form: TransactionForm) => void;
  onRemove: () => void;
};

function DraftCard({ form, open, context, categories, onToggle, onChange, onRemove }: DraftProps) {
  const wallet = context.wallets.find((w) => w.id === form.walletId)?.name;
  const target = context.wallets.find((w) => w.id === form.targetWalletId)?.name;
  const category = categories.find((c) => c.id === form.categoryId)?.name;
  const facts = [
    form.type === 'DEBT' ? null : form.type === 'TRANSFER' ? `${wallet ?? '?'} → ${target ?? 'pilih tujuan'}` : wallet,
    form.type === 'EXPENSE' || form.type === 'INCOME' ? (category ?? 'Tanpa kategori') : null,
    form.counterpartyName,
    formatDate(form.date),
  ];
  const problem = validateForm(form, context);
  return (
    <Card size="sm" style={{ gap: 12 }} testID="voice-draft-card">
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row' }}><TypeBadge type={form.type} /></View>
          <T weight="bold" numberOfLines={2}>{form.description}</T>
          <T weight="display" size={20} money>{rupiah(parseAmount(form.amountInput))}</T>
          <T size={12} color={colors.muted}>{facts.filter(Boolean).join(' · ')}</T>
          {form.coupleMode === 'NONE' ? null : <T size={12} color={colors.lavenderSoft}>{form.coupleMode === 'EACH_PAYS' ? 'Bayar masing-masing' : 'Patungan'} dengan {context.couple?.partnerName ?? 'pasangan'}</T>}
        </View>
        <IconButton icon={Pencil} label={`Ubah ${form.description}`} color={open ? colors.yellow : colors.canvas} iconColor={open ? colors.ink : colors.cream} onPress={onToggle} />
        <IconButton icon={Trash2} label={`Hapus ${form.description}`} onPress={onRemove} />
      </View>
      {problem && !open ? <T size={12.5} weight="bold" color={colors.warningText}>{problem}</T> : null}
      {open ? <TransactionFields form={form} onChange={onChange} context={context} categories={categories} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recorder: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  micArea: { width: 130, height: 118, alignItems: 'center', justifyContent: 'center' },
  mic: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  pulse: { position: 'absolute', width: 88, height: 88, borderRadius: 44, backgroundColor: colors.orange },
  example: { padding: 12, borderRadius: 14, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.card },
});
