import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, TextLink } from '@/components/button';
import { Line } from '@/components/panel';
import { T, useMoney } from '@/components/text';
import { dayLabel } from '@/lib/format';
import { openSettle } from '@/lib/nav';
import { useApp } from '@/lib/queries';
import { describeDebt, settleAction } from '@/lib/settlement';
import { openDetail } from '@/lib/store';
import type { Transaction } from '@/lib/types';
import { colors } from '@/theme';

type Props = {
  debts: Transaction[];
  /** Sisanya baru terlihat setelah "Lihat lainnya" ditekan. */
  limit?: number;
  /** Dipanggil sebelum layar lain dibuka, untuk menutup lembar yang memuat daftar ini. */
  onLeave?: () => void;
};

/** Siapa belum bayar siapa. Barisnya membuka rincian, tombolnya langsung melunasi. */
export function DebtList({ debts, limit = debts.length, onLeave }: Props) {
  const { userId, couple } = useApp();
  const money = useMoney();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? debts : debts.slice(0, limit);
  return (
    <View>
      {visible.map((tx, index) => {
        const action = settleAction(tx, userId, couple?.id ?? null);
        return (
          <View key={tx.id} testID={`debt-row-${tx.id}`}>
            {index > 0 ? <Line /> : null}
            <View style={styles.row}>
              <Pressable
                testID={`debt-open-${tx.id}`}
                accessibilityRole="button"
                style={styles.text}
                onPress={() => {
                  onLeave?.();
                  openDetail(tx);
                }}
              >
                <T weight="bold" money>{describeDebt(tx)} {money(tx.amount)}</T>
                <T size={14} color={colors.muted} numberOfLines={2}>{tx.description}, {dayLabel(tx.date)}</T>
              </Pressable>
              {action ? (
                <Button
                  tone="mint"
                  testID={`debt-settle-${tx.id}`}
                  label={action.label}
                  onPress={() => {
                    onLeave?.();
                    openSettle(tx, action.mode);
                  }}
                />
              ) : null}
            </View>
          </View>
        );
      })}
      {visible.length < debts.length ? <TextLink testID="debts-show-all" label={`Lihat ${debts.length - visible.length} lainnya`} onPress={() => setShowAll(true)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 8, paddingVertical: 10 },
  text: { flexGrow: 1, flexShrink: 1, flexBasis: 150, minHeight: 44, justifyContent: 'center' },
});
