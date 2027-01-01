import { useMutation } from '@tanstack/react-query';
import { Send } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Button, ButtonRow } from '@/components/button';
import { Loading, Notice } from '@/components/feedback';
import { Toggle } from '@/components/fields';
import { Panel } from '@/components/panel';
import { Screen } from '@/components/screen';
import { T } from '@/components/text';
import { api } from '@/lib/api';
import { rupiah } from '@/lib/format';
import { errorText, useProfile, useSave } from '@/lib/queries';
import type { RecapResult, User } from '@/lib/types';
import { colors } from '@/theme';

const PERIODS = [
  { period: 'weekly', field: 'emailWeeklyRecap', label: 'Mingguan', text: 'Ringkasan 7 hari, tiap akhir pekan' },
  { period: 'monthly', field: 'emailMonthlyRecap', label: 'Bulanan', text: 'Ringkasan sebulan, tiap awal bulan' },
] as const;

/** Rekap berkala lewat email, dan kirim sekarang untuk mencoba. */
export default function RecapScreen() {
  const { data, error, refetch } = useProfile();
  const preference = useSave((change: Partial<User>) => api.patch('/api/profile', change));
  const sending = useMutation({ mutationFn: (period: 'weekly' | 'monthly') => api.post<RecapResult>('/api/reports/send-recap', { period }) });
  const user = data?.user;
  return (
    <Screen back title="Rekap lewat email" testID="recap-page">
      <Notice text={errorText(error)} onRetry={() => void refetch()} />
      {user ? (
        <>
          <Panel>
            {PERIODS.map(({ field, label, period, text }) => (
              <Toggle
                key={field}
                testID={`settings-${period}-recap-toggle`}
                label={label}
                text={text}
                disabled={preference.isPending}
                value={(preference.isPending ? preference.variables[field] : undefined) ?? user[field] ?? true}
                onChange={(next) => preference.mutate({ [field]: next })}
              />
            ))}
            <T color={colors.muted}>Hanya dikirim kalau ada catatan di periode itu.</T>
            <Notice text={errorText(preference.error)} />
          </Panel>
          <Panel title="Kirim sekarang" style={{ gap: 14 }}>
            <T color={colors.soft}>Ke {user.email}</T>
            <ButtonRow>
              {PERIODS.map(({ label, period }) => (
                <Button key={period} fill tone="white" icon={Send} testID={`settings-send-${period}-recap-btn`} label={label} loading={sending.isPending && sending.variables === period} disabled={sending.isPending} onPress={() => sending.mutate(period)} />
              ))}
            </ButtonRow>
            <Notice text={errorText(sending.error)} />
            {sending.data ? <Result result={sending.data} email={user.email} /> : null}
          </Panel>
        </>
      ) : error ? null : (
        <Loading />
      )}
    </Screen>
  );
}

function Result({ result: { sent, code, error, preview }, email }: { result: RecapResult; email: string }) {
  // Pesan server untuk kode ini ditujukan ke pengelola situs, bukan pengguna.
  const problem = code === 'RESEND_DOMAIN_RESTRICTED' ? undefined : error;
  return (
    <View style={{ gap: 8 }} testID="settings-recap-feedback">
      <Notice tone="info" text={sent ? `Rekap dikirim ke ${email}.` : (problem ?? 'Email belum bisa dikirim ke alamat ini. Coba lagi nanti.')} />
      {preview ? (
        <>
          <T weight="bold">{preview.periodLabel}</T>
          {([['Masuk', preview.totalIncome], ['Keluar', preview.totalExpense], ['Selisih', preview.netCashflow]] as const).map(([label, value]) => (
            <View key={label} style={styles.total}>
              <T color={colors.soft}>{label}</T>
              <T weight="bold" money>{rupiah(value)}</T>
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ total: { flexDirection: 'row', justifyContent: 'space-between' } });
