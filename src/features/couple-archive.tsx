import { CircleCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { DebtBadge, TypeBadge } from '@/components/badges';
import { Button } from '@/components/button';
import { Card, SectionTitle } from '@/components/card';
import { T } from '@/components/text';
import { formatDate, rupiah } from '@/lib/format';
import { useUserId } from '@/lib/queries';
import type { ArchivedCoupleSpace } from '@/lib/types';
import { colors } from '@/theme';
import { partyOf } from './transaction-row';
import { openSettle } from './transaction-sheet';

export function CoupleArchive({ spaces }: { spaces: ArchivedCoupleSpace[] }) {
  const userId = useUserId();
  return (
    <Card>
      <SectionTitle title="Arsip Ruang Pasangan" text="Hanya bisa dibaca. Sisa hutang tetap bisa dilunasi." />
      <View style={{ gap: 14 }}>
        {spaces.map((space) => {
          const unpaid = space.unsettledObligations.filter((tx) => tx.userId === userId && tx.debtStatus !== 'SETTLED');
          return (
            <View key={space.id} style={styles.box}>
              <T weight="display" size={16}>{space.name}</T>
              <T size={12.5} color={colors.muted} money>
                {space.archivedAt ? `Diarsipkan ${formatDate(space.archivedAt)} · ` : ''}Pengeluaran bersama {rupiah(space.summary.totalSharedExpense)}
              </T>
              {unpaid.map((tx) => (
                <View key={tx.id} style={styles.item}>
                  <T weight="bold" size={13.5} money>{tx.description} · {rupiah(tx.amount)}</T>
                  <View style={styles.badges}>
                    <TypeBadge type={tx.type} />
                    <DebtBadge status={tx.debtStatus} />
                  </View>
                  <Button compact label={`Lunasi dengan ${partyOf(tx) ?? 'pasangan'}`} icon={CircleCheck} color={colors.mint} onPress={() => openSettle(tx, 'SETTLE_EXTERNAL')} />
                </View>
              ))}
              {space.transactions.slice(0, 5).map((tx) => (
                <T key={tx.id} size={12.5} color={colors.soft} money numberOfLines={1}>{formatDate(tx.date)} · {tx.description} · {rupiah(tx.amount)}</T>
              ))}
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8, padding: 14, borderRadius: 18, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.canvas },
  item: { gap: 8, paddingVertical: 10, borderTopWidth: 1, borderColor: colors.line },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
