import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { Copy, ImageUp, QrCode, ScanQrCode, Share2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Keyboard, Share, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { encode } from 'uqr';

import { Button, ButtonRow } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { StickerCard } from '@/components/panel';
import { T } from '@/components/text';
import { inviteUrl, readInvite, type InviteKind } from '@/lib/invite';
import { showToast } from '@/lib/store';
import { colors } from '@/theme';

/** Kode undangan yang bisa disalin, dibagikan sebagai tautan, atau dipindai sebagai QR. */
export function InviteCard({ kind, code, shareText, primary }: { kind: InviteKind; code: string; shareText: string; primary?: boolean }) {
  const [showQr, setShowQr] = useState(false);
  const url = inviteUrl(kind, code);
  const copy = async () => {
    await Clipboard.setStringAsync(code);
    showToast({ message: 'Kode disalin.' });
  };
  return (
    <View style={{ gap: 14 }} testID={`invite-${kind}`}>
      <StickerCard color={colors.white} style={{ alignItems: 'center' }}>
        {showQr ? <Qr text={url} label={`Kode QR ${code}`} /> : null}
        <T weight="display" size={28} color={colors.ink} center selectable testID={`invite-code-${kind}`} style={{ letterSpacing: 3 }}>{code}</T>
      </StickerCard>
      <Button tone={primary ? 'primary' : 'white'} testID={`invite-share-${kind}`} label="Bagikan" icon={Share2} onPress={() => void Share.share({ message: `${shareText} ${url}` })} />
      <ButtonRow>
        <Button fill testID={`invite-copy-${kind}`} label="Salin kode" icon={Copy} onPress={() => void copy()} />
        <Button fill testID={`invite-qr-${kind}`} label={showQr ? 'Tutup QR' : 'Lihat QR'} icon={QrCode} onPress={() => setShowQr(!showQr)} />
      </ButtonRow>
    </View>
  );
}

function Qr({ text, label }: { text: string; label: string }) {
  const { path, size } = useMemo(() => {
    const qr = encode(text, { border: 1, ecc: 'M' });
    const dots = qr.data.flatMap((row, y) => row.map((filled, x) => (filled ? `M${x} ${y}h1v1h-1z` : '')));
    return { path: dots.join(''), size: qr.size };
  }, [text]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={220} height={220} viewBox={`0 0 ${size} ${size}`}><Path d={path} fill={colors.ink} /></Svg>
    </View>
  );
}

type FormProps = {
  kind: InviteKind;
  label: string;
  submitLabel: string;
  initialCode: string;
  busy: boolean;
  error?: string | null;
  /** Matikan bila sudah ada tombol utama lain di layar yang sama. */
  primary?: boolean;
  onSubmit: (code: string) => void;
};

/** Kolom kode undangan: diketik, ditempel sebagai tautan, atau dipindai dari QR. */
export function InviteCodeForm({ kind, label, submitLabel, initialCode, busy, error, primary = true, onSubmit }: FormProps) {
  const [text, setText] = useState(initialCode);
  const [scanning, setScanning] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const submit = (raw: string, message: string) => {
    const code = readInvite(raw, kind);
    setProblem(code ? null : message);
    if (!code) return;
    setText(code);
    onSubmit(code);
  };
  const toggleScanner = () => {
    Keyboard.dismiss();
    setProblem(null);
    setScanning(!scanning);
  };
  return (
    <View style={{ gap: 14 }}>
      <Field label={label}>
        <Input
          testID="invite-code-input"
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="Misalnya ABCD2345"
          value={text}
          onChangeText={(next) => {
            setText(next);
            setProblem(null);
          }}
          onSubmitEditing={() => submit(text, CODE_HINT)}
        />
      </Field>
      <Notice text={problem ?? error} testID="invite-code-error" />
      {scanning ? (
        <Scanner
          onProblem={setProblem}
          onRead={(raw) => {
            setScanning(false);
            submit(raw, 'Ini bukan QR undangan yang cocok.');
          }}
        />
      ) : null}
      <ButtonRow>
        <Button fill testID="invite-scan-btn" label={scanning ? 'Tutup kamera' : 'Pindai QR'} icon={ScanQrCode} onPress={toggleScanner} />
        <Button fill tone={primary ? 'primary' : 'quiet'} testID="invite-submit-btn" label={submitLabel} loading={busy} onPress={() => submit(text, CODE_HINT)} />
      </ButtonRow>
    </View>
  );
}

const CODE_HINT = 'Kode berisi 6 sampai 8 huruf dan angka.';

/** Kamera pembaca QR, dengan cadangan membaca dari gambar di galeri. */
function Scanner({ onRead, onProblem }: { onRead: (text: string) => void; onProblem: (text: string | null) => void }) {
  const [permission, askPermission] = useCameraPermissions();
  const [done, setDone] = useState(false);
  const readImage = async () => {
    onProblem(null);
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
    const uri = picked.assets?.[0]?.uri;
    if (!uri) return;
    try {
      const [found] = await scanFromURLAsync(uri, ['qr']);
      if (found) onRead(found.data);
      else onProblem('QR tidak terbaca. Pakai gambar yang terang dan utuh.');
    } catch {
      // Pemindainya butuh Layanan Google Play, yang tidak ada di sebagian HP.
      onProblem('HP ini belum bisa membaca QR. Ketik saja kodenya di atas.');
    }
  };
  return (
    <View style={{ gap: 12 }} testID="qr-scanner">
      {permission?.granted ? (
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={done ? undefined : ({ data }) => {
            setDone(true);
            onRead(data);
          }}
        />
      ) : (
        <>
          <Notice tone="info" text={permission?.canAskAgain === false ? 'Izin kamera belum aktif. Nyalakan di pengaturan HP, atau pakai gambar QR.' : 'Kamera hanya dipakai untuk membaca QR.'} />
          {permission?.canAskAgain === false ? null : <Button tone="mint" testID="qr-permission-btn" label="Izinkan kamera" onPress={() => void askPermission()} />}
        </>
      )}
      <Button testID="qr-image-btn" label="Pakai gambar QR" icon={ImageUp} onPress={() => void readImage()} />
    </View>
  );
}

const styles = StyleSheet.create({ camera: { width: '100%', aspectRatio: 1, borderRadius: 16, overflow: 'hidden' } });
