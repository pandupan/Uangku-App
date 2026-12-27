import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Download } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip } from '@/components/button';
import { Notice } from '@/components/feedback';
import { DateField, Field, MonthSwitcher } from '@/components/fields';
import { FormScreen } from '@/components/screen';
import { T } from '@/components/text';
import { downloadExport } from '@/lib/api';
import { currentMonth, today } from '@/lib/format';
import { errorText } from '@/lib/queries';
import { colors } from '@/theme';

type Scope = 'month' | 'range' | 'all';
type Format = 'csv' | 'json';
const SCOPES: { id: Scope; label: string }[] = [
  { id: 'month', label: 'Per Bulan' },
  { id: 'range', label: 'Per Periode' },
  { id: 'all', label: 'Semua' },
];
const FORMATS: Record<Format, { label: string; text: string; mimeType: string }> = {
  csv: { label: 'CSV', text: 'Siap dibuka di Excel atau Google Sheets.', mimeType: 'text/csv' },
  json: { label: 'JSON', text: 'Cadangan data lengkap beserta ringkasannya.', mimeType: 'application/json' },
};

export default function Export() {
  const params = useLocalSearchParams<{ month?: string }>();
  const [scope, setScope] = useState<Scope>('month');
  const [format, setFormat] = useState<Format>('csv');
  const [month, setMonth] = useState(params.month ?? currentMonth());
  const [start, setStart] = useState(`${month}-01`);
  const [end, setEnd] = useState(today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (scope === 'range' && start > end) return setError('Tanggal mulai tidak boleh melebihi tanggal selesai.');
    setBusy(true);
    setError(null);
    const period: Record<string, string> = scope === 'month' ? { month } : scope === 'range' ? { startDate: start, endDate: end } : {};
    const label = scope === 'month' ? month : scope === 'range' ? `${start}-sd-${end}` : 'semua';
    try {
      const uri = await downloadExport(new URLSearchParams({ scope, format, ...period }).toString(), `uangku-ekspor-${label}.${format}`);
      await Sharing.shareAsync(uri, { mimeType: FORMATS[format].mimeType, dialogTitle: 'Simpan atau kirim ekspor UangKU' });
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };

  return (
    <FormScreen
      back
      title="Ekspor Data"
      footer={
        <>
          <Notice tone="error" text={error} />
          <Button testID="export-run" label="Siapkan File" icon={Download} loading={busy} onPress={() => void run()} />
        </>
      }
    >
      <Field label="Rentang Data">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SCOPES.map((s) => <Chip key={s.id} label={s.label} selected={s.id === scope} onPress={() => setScope(s.id)} />)}
        </View>
      </Field>
      {scope === 'month' ? <MonthSwitcher month={month} onChange={setMonth} /> : null}
      {scope === 'range' ? (
        <>
          <Field label="Tanggal Mulai"><DateField title="Tanggal Mulai" value={start} max={end} onChange={setStart} /></Field>
          <Field label="Tanggal Selesai"><DateField title="Tanggal Selesai" value={end} min={start} onChange={setEnd} /></Field>
        </>
      ) : null}
      {scope === 'all' ? <T color={colors.soft}>Mencakup seluruh transaksi pribadi dan transaksi Ruang Pasangan di akunmu.</T> : null}
      <Field label="Format File" hint={FORMATS[format].text}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(Object.keys(FORMATS) as Format[]).map((f) => <Chip key={f} label={FORMATS[f].label} selected={f === format} color={colors.mint} onPress={() => setFormat(f)} />)}
        </View>
      </Field>
      <T size={13} color={colors.muted}>Setelah siap, pilih tempat menyimpan atau aplikasi tujuan.</T>
    </FormScreen>
  );
}
