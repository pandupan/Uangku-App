import { useMutation } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { EmptyState, Loading, Notice } from '@/components/feedback';
import { Toggle } from '@/components/fields';
import { IconBox } from '@/components/icons';
import { Panel } from '@/components/panel';
import { Screen } from '@/components/screen';
import { T } from '@/components/text';
import { api } from '@/lib/api';
import { dayLabel } from '@/lib/format';
import { iconName, signedAmount } from '@/lib/labels';
import { open } from '@/lib/nav';
import { errorText, refreshSchedules, useApp, useRecurring } from '@/lib/queries';
import { describeSchedule } from '@/lib/schedule';
import type { Recurring } from '@/lib/types';
import { colors } from '@/theme';

export default function RecurringScreen() {
  const { user } = useApp();
  // Menunggu data Beranda, karena jadwal hari ini baru dicatat server saat data itu dibaca.
  const { data, error, refetch } = useRecurring(!!user);
  return (
    <Screen
      back
      title="Transaksi rutin"
      testID="recurring-page"
      actions={<Button tone="primary" testID="recurring-add-btn" label="Tambah" icon={Plus} disabled={!user} onPress={() => open('/recurring-form')} />}
    >
      <Notice text={errorText(error)} onRetry={() => void refetch()} />
      {data || error ? null : <Loading />}
      {data?.items.length === 0 ? <EmptyState title="Belum ada transaksi rutin" text="Gaji, tagihan, atau tabungan bisa tercatat sendiri tepat waktu." /> : null}
      {data?.items.map((item) => <RecurringCard key={item.id} item={item} />)}
    </Screen>
  );
}

function statusText({ wallet, isActive, nextRunDate }: Recurring): string {
  if (!wallet || wallet.isArchived) return 'Dompetnya sudah tidak ada. Pilih dompet lain dulu.';
  return isActive ? `Berikutnya: ${dayLabel(nextRunDate)}` : 'Tidak dicatat sampai diaktifkan lagi';
}

function RecurringCard({ item }: { item: Recurring }) {
  const toggle = useMutation({
    mutationFn: async (isActive: boolean) => {
      await api.patch(`/api/recurring/${item.id}`, { isActive });
      await refreshSchedules(item.nextRunDate);
    },
  });
  const wallets = [item.wallet?.name, item.targetWallet?.name].filter(Boolean).join(' ke ');
  return (
    <Panel testID={`recurring-item-${item.id}`} style={{ paddingVertical: 12 }}>
      <Pressable testID={`recurring-edit-btn-${item.id}`} accessibilityRole="button" onPress={() => open({ pathname: '/recurring-form', params: { id: item.id } })} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
        <IconBox name={iconName(item.type, item.category)} color={item.category?.color} />
        <View style={{ flex: 1 }}>
          <T weight="bold">{item.description}</T>
          <T size={14} color={colors.soft}>{describeSchedule({ frequency: item.frequency, day: item.dayOfMonth ?? item.dayOfWeek ?? 1 })}</T>
          <T size={14} color={colors.muted}>{[item.category?.name, wallets].filter(Boolean).join(', ')}</T>
        </View>
        <T weight="bold" money color={item.type === 'INCOME' ? colors.mint : colors.cream}>{signedAmount(item)}</T>
      </Pressable>
      <Toggle testID={`recurring-toggle-${item.id}`} label={item.isActive ? 'Aktif' : 'Dijeda'} text={statusText(item)} value={item.isActive} disabled={toggle.isPending} onChange={(isActive) => toggle.mutate(isActive)} />
      <Notice text={errorText(toggle.error)} />
    </Panel>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 } });
