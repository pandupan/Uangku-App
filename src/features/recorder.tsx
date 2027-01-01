import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState, type RecordingOptions } from 'expo-audio';
import { File } from 'expo-file-system';
import { Mic, Square } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { T } from '@/components/text';
import type { LocalFile } from '@/lib/api';
import { formatDuration } from '@/lib/format';
import { colors, sticker } from '@/theme';

const MAX_SECONDS = 120;
/** Suara cukup mono; berkasnya jadi kecil dan cepat terkirim. */
const RECORDING: RecordingOptions = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000 };
const FILE = Platform.OS === 'web' ? { name: 'catatan-suara.webm', type: 'audio/webm' } : { name: 'catatan-suara.m4a', type: 'audio/mp4' };

type Props = {
  /** Yang sedang dikerjakan setelah merekam. Selama terisi, tombolnya tidak bisa ditekan. */
  status: string | null;
  /** Rekamannya dihapus dari HP setelah janji ini selesai. */
  onRecorded: (file: LocalFile) => Promise<unknown>;
  onStart: () => void;
  onProblem: (text: string) => void;
  onRecordingChange: (recording: boolean) => void;
};

/** Tombol rekam. Berhenti sendiri setelah dua menit. */
export function Recorder({ status, onRecorded, onStart, onProblem, onRecordingChange }: Props) {
  const recorder = useAudioRecorder(RECORDING);
  const { isRecording, durationMillis } = useAudioRecorderState(recorder, 250);
  const [starting, setStarting] = useState(false);
  const stopping = useRef(false);
  const seconds = Math.floor(durationMillis / 1000);

  const start = async () => {
    onStart();
    setStarting(true);
    try {
      if ((await requestRecordingPermissionsAsync()).granted) {
        await setAudioModeAsync({ allowsRecording: true });
        await recorder.prepareToRecordAsync();
        recorder.record();
        stopping.current = false;
      } else {
        onProblem('Izin mikrofon belum aktif. Nyalakan di pengaturan HP, atau ketik saja catatannya.');
      }
    } catch {
      onProblem('Mikrofon belum bisa dipakai. Coba lagi, atau ketik saja catatannya.');
    }
    setStarting(false);
  };

  const stop = async () => {
    if (stopping.current) return;
    stopping.current = true;
    await recorder.stop();
    const { uri } = recorder;
    if (!uri) return onProblem('Rekamannya kosong. Coba lagi ya.');
    await onRecorded({ uri, ...FILE });
    if (Platform.OS !== 'web') discard(uri);
  };

  useEffect(() => {
    if (isRecording && seconds >= MAX_SECONDS) void stop();
  });
  useEffect(() => onRecordingChange(isRecording), [isRecording, onRecordingChange]);

  const busy = starting || status !== null;
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <View style={styles.area}>
        {isRecording ? <Pulse /> : null}
        <Pressable
          testID="voice-record-btn"
          accessibilityRole="button"
          accessibilityLabel={isRecording ? 'Selesai merekam' : 'Mulai merekam'}
          disabled={busy}
          onPress={() => void (isRecording ? stop() : start())}
          style={({ pressed }) => [sticker.md, styles.button, pressed && { transform: [{ translateY: 2 }] }]}
        >
          {busy ? <ActivityIndicator size="large" color={colors.ink} /> : isRecording ? <Square size={38} color={colors.ink} fill={colors.ink} /> : <Mic size={44} color={colors.ink} strokeWidth={2.2} />}
        </Pressable>
      </View>
      {isRecording ? <T weight="display" size={22} money accessibilityRole="timer">{formatDuration(seconds)}</T> : null}
      <T color={colors.soft} accessibilityLiveRegion="polite">{status ?? (isRecording ? 'Ketuk lagi kalau sudah selesai' : 'Bisa beberapa catatan sekaligus')}</T>
    </View>
  );
}

function discard(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // Berkas sementara di cache; Android membersihkannya sendiri bila gagal dihapus.
  }
}

function Pulse() {
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.set(withRepeat(withTiming(1, { duration: 1100 }), -1, false));
  }, [grow]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - grow.get()), transform: [{ scale: 1 + grow.get() * 0.4 }] }));
  return <Animated.View style={[styles.pulse, ring]} />;
}

const SIZE = 108;
const styles = StyleSheet.create({
  area: { width: SIZE * 1.4, height: SIZE + 16, alignItems: 'center', justifyContent: 'center' },
  button: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  pulse: { position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.orange },
});
