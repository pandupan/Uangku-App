import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Download } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, ChipGroup } from '@/components/button';
import { Notice } from '@/components/feedback';
import { DateField, Field, MonthPicker } from '@/components/fields';
import { FormScreen } from '@/components/screen';
import { downloadExport } from '@/lib/api';
import { currentMonth, shiftDay, shiftMonth } from '@/lib/format';
import { errorText, useApp } from '@/lib/queries';

const FORMATS = {
  pdf: { hint: 'Laporan rapi dengan grafik dan tabel, siap dicetak.', mimeType: 'application/pdf' },
  csv: { hint: 'Bisa dibuka di Excel atau Google Sheets.', mimeType: 'text/csv' },
  json: { hint: 'Salinan lengkap untuk cadangan.', mimeType: 'application/json' },
};
const OWNERS = {
  all: { label: 'Semua', hint: 'Catatan pribadimu dan catatan berdua.' },
  personal: { label: 'Pribadi', hint: 'Hanya catatan pribadimu.' },
  couple: { label: 'Berdua', hint: 'Hanya catatan berdua di Ruang Pasangan.' },
};
type Format = keyof typeof FORMATS;
type Owner = keyof typeof OWNERS;

/** Unduh catatan sebagai PDF, CSV, atau JSON, lalu simpan atau kirim ke aplikasi lain. */
export default function ExportScreen() {
  const params = useLocalSearchParams<{ month?: string; scope?: string }>();
  const { couple, coupleMode } = useApp();
  const hasCouple = coupleMode && couple !== null;
  const all = params.month === 'ALL';
  const initialMonth = all || !params.month ? currentMonth() : params.month;
  const [format, setFormat] = useState<Format>('pdf');
  const [scope, setScope] = useState<'month' | 'range' | 'all'>(all ? 'all' : 'month');
  const [owner, setOwner] = useState<Owner>(params.scope === 'couple' ? 'couple' : 'all');
  const [month, setMonth] = useState(initialMonth);
  const [startDate, setStartDate] = useState(`${initialMonth}-01`);
  const [endDate, setEndDate] = useState(() => shiftDay(`${shiftMonth(initialMonth, 1)}-01`, -1));

  const download = useMutation({
    mutationFn: async () => {
      const period: Record<string, string> = scope === 'month' ? { month } : scope === 'range' ? { startDate, endDate } : {};
      const query = new URLSearchParams({ format, scope, dataScope: hasCouple ? owner : 'all', ...period });
      const uri = await downloadExport(query.toString(), `uangku.${format}`);
      await Sharing.shareAsync(uri, { mimeType: FORMATS[format].mimeType, dialogTitle: 'Simpan atau kirim catatan' });
    },
  });
  return (
    <FormScreen
      title="Unduh catatan"
      testID="export-screen"
      locked={download.isPending}
      footer={
        <>
          <Notice text={errorText(download.error)} testID="export-result" />
          <Button tone="primary" testID="export-download-btn" label={download.isPending ? 'Menyiapkan file' : `Unduh ${format.toUpperCase()}`} icon={Download} loading={download.isPending} onPress={() => download.mutate()} />
        </>
      }
    >
      <Field label="Jenis file" hint={FORMATS[format].hint}>
        <ChipGroup fill value={format} onChange={setFormat} options={(Object.keys(FORMATS) as Format[]).map((value) => ({ value, label: value.toUpperCase(), testID: `export-format-${value}` }))} />
      </Field>
      <Field label="Catatan yang diunduh">
        <ChipGroup
          value={scope}
          onChange={setScope}
          options={[
            { value: 'month', label: 'Sebulan', testID: 'export-scope-month' },
            { value: 'range', label: 'Pilih tanggal', testID: 'export-scope-range' },
            { value: 'all', label: 'Semua', testID: 'export-scope-all' },
          ]}
        />
        {scope === 'month' ? <View style={{ alignSelf: 'flex-start' }}><MonthPicker month={month} onChange={setMonth} /></View> : null}
      </Field>
      {scope === 'range' ? (
        <>
          <Field label="Dari"><DateField testID="export-start-date" title="Dari" value={startDate} max={endDate} onChange={setStartDate} /></Field>
          <Field label="Sampai"><DateField testID="export-end-date" title="Sampai" value={endDate} min={startDate} onChange={setEndDate} /></Field>
        </>
      ) : null}
      {hasCouple ? (
        <Field label="Milik siapa" hint={OWNERS[owner].hint}>
          <ChipGroup fill value={owner} onChange={setOwner} options={(Object.keys(OWNERS) as Owner[]).map((value) => ({ value, label: OWNERS[value].label, testID: `export-datascope-${value}` }))} />
        </Field>
      ) : null}
    </FormScreen>
  );
}
