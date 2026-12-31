import { HeartHandshake } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { CoupleArt } from '@/components/brand';
import { Button, ButtonRow } from '@/components/button';
import { Menu, MenuLink, Panel, StickerCard } from '@/components/panel';
import { Balance, HIDDEN, T } from '@/components/text';
import { monthLabel } from '@/lib/format';
import { open, openForm } from '@/lib/nav';
import { isWaitingForMe } from '@/lib/settlement';
import { usePrefs } from '@/lib/store';
import type { CoupleInfo, Dashboard } from '@/lib/types';
import { colors } from '@/theme';
import { DebtList } from './debt-list';

/** Ringkasan uang berdua di Beranda. Rinciannya ada di layar Berdua. */
export function CoupleView({ data, couple }: { data: Dashboard; couple: CoupleInfo }) {
  const { balanceHidden } = usePrefs();
  const { netDebtText = '', totalSharedBalance, totalSharedExpense } = data.couple;
  const debts = data.unsettledTransactions.filter((tx) => tx.coupleSpaceId === couple.id && !isWaitingForMe(tx));
  return (
    <>
      <StickerCard color={colors.plum} testID="couple-summary-card">
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <T weight="semibold" color={colors.soft}>Uang bersama</T>
            <Balance weight="display" size={29} fit color={colors.yellow} value={totalSharedBalance} testID="couple-shared-balance" />
            <T color={colors.soft}>Keluar {monthLabel(data.month)} <Balance color={colors.soft} value={totalSharedExpense} testID="couple-shared-expense" /></T>
          </View>
          <CoupleArt width={80} />
        </View>
        <NetDebt text={balanceHidden ? netDebtText.replace(/Rp\s[\d.]+/, HIDDEN) : netDebtText} />
      </StickerCard>
      {couple.partnerId ? <SplitButtons /> : null}
      <Panel title="Belum lunas" testID="couple-unsettled">
        {debts.length > 0 ? <DebtList debts={debts} limit={3} /> : <T color={colors.muted}>Semua sudah lunas.</T>}
      </Panel>
      <Menu>
        <MenuLink
          testID="dashboard-open-couple-link"
          icon={HeartHandshake}
          title={`Buka ${couple.name}`}
          text={couple.partnerId ? 'Siapa bayar berapa, dompet, dan catatan berdua' : 'Pasanganmu belum bergabung. Kirim kodenya dari sini.'}
          onPress={() => open('/couple')}
        />
      </Menu>
    </>
  );
}

export const NetDebt = ({ text }: { text: string }) => (
  <View style={styles.net}><T weight="bold" color={colors.ink} money testID="couple-net-debt">{text}</T></View>
);

export function SplitButtons() {
  return (
    <ButtonRow>
      <Button fill tone="primary" testID="couple-add-patungan-btn" label="Catat patungan" onPress={() => openForm({ type: 'EXPENSE', split: 'TALANGI' })} />
      <Button fill tone="mint" testID="couple-add-each-pays-btn" label="Bayar sendiri-sendiri" onPress={() => openForm({ type: 'EXPENSE', split: 'EACH_PAYS' })} />
    </ButtonRow>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  net: { backgroundColor: colors.mint, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, marginTop: 14 },
});
