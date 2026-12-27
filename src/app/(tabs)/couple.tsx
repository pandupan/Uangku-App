import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { BellRing, Check, CircleCheck, Copy, Image as ImageIcon, LogOut, Plus, Share2, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { Badge, DebtBadge, TypeBadge } from '@/components/badges';
import { Button } from '@/components/button';
import { Card, SectionTitle } from '@/components/card';
import { EmptyState, Notice, Skeleton } from '@/components/feedback';
import { MonthSwitcher } from '@/components/fields';
import { Avatar, WalletIcon } from '@/components/icons';
import { TabScreen } from '@/components/screen';
import { ConfirmSheet } from '@/components/sheet';
import { T } from '@/components/text';
import { CoupleArchive } from '@/features/couple-archive';
import { CoupleStart } from '@/features/couple-start';
import { partyOf, TransactionRow } from '@/features/transaction-row';
import { openSettle, TransactionSheet } from '@/features/transaction-sheet';
import { api } from '@/lib/api';
import { currentMonth, formatDate, rupiah } from '@/lib/format';
import { errorText, pendingFor, useCouple, useSave, useUserId } from '@/lib/queries';
import { settleActionFor } from '@/lib/transaction';
import type { CoupleSpace, Transaction } from '@/lib/types';
import { useRefresh } from '@/lib/use-refresh';
import { colors } from '@/theme';

export default function Couple() {
  const [month, setMonth] = useState(currentMonth);
  const { data, error } = useCouple(month);
  const refresh = useRefresh();
  const space = data?.activeSpace;
  return (
    <TabScreen eyebrow="Ruang Pasangan" title={space?.name ?? 'Pasangan'} {...refresh}>
      <Notice tone="error" text={errorText(error)} />
      {!data && !error ? <><Skeleton height={190} /><Skeleton height={130} /><Skeleton height={220} /></> : null}
      {space ? <Space space={space} month={month} onMonth={setMonth} /> : data ? <CoupleStart /> : null}
      {data?.archivedSpaces.length ? <CoupleArchive spaces={data.archivedSpaces} /> : null}
    </TabScreen>
  );
}

function Space({ space, month, onMonth }: { space: CoupleSpace; month: string; onMonth: (m: string) => void }) {
  const userId = useUserId();
  const [open, setOpen] = useState<Transaction | null>(null);
  const { summary } = space;
  const incoming = pendingFor(space.pendingConfirmations, userId);
  const waiting = space.pendingConfirmations.filter((tx) => tx.type === 'DEBT' && tx.userId === userId).length;
  const obligations = space.unsettledObligations.filter((tx) => tx.userId === userId);
  const paired = space.members.length > 1;
  const record = (mode: 'EACH_PAYS' | 'TALANGI') => router.push({ pathname: '/transaction', params: { mode } });

  return (
    <>
      <Members space={space} userId={userId} />

      {incoming.length ? (
        <Card color={colors.yellow} style={{ gap: 12 }}>
          <View style={styles.row}>
            <BellRing size={20} color={colors.ink} />
            <T weight="display" size={17} color={colors.ink} style={{ flex: 1 }}>Konfirmasi Pelunasan ({incoming.length})</T>
          </View>
          {incoming.map((tx) => (
            <View key={tx.id} style={styles.paper}>
              <T weight="bold" color={colors.ink} money>{partyOf(tx) ?? 'Pasangan'} melunasi {rupiah(tx.amount)}</T>
              <T size={12.5} color={colors.inkMuted}>{tx.description} · {formatDate(tx.date)}</T>
              <View style={styles.wrap}>
                <Button compact testID={`confirm-${tx.id}`} label="Periksa & Konfirmasi" icon={ShieldCheck} color={colors.mint} onPress={() => openSettle(tx, 'CONFIRM')} />
                {tx.settlementProofKey ? <Button compact label="Lihat Bukti" icon={ImageIcon} color={colors.cream} onPress={() => router.push({ pathname: '/attachment', params: { key: tx.settlementProofKey ?? '' } })} /> : null}
              </View>
            </View>
          ))}
        </Card>
      ) : null}
      {waiting ? <Notice text={`${waiting} pelunasanmu menunggu konfirmasi pasangan. Saldo berubah setelah dikonfirmasi.`} /> : null}

      <MonthSwitcher month={month} onChange={onMonth} />
      <Card color={colors.plum} pattern="dots" style={{ gap: 14 }}>
        <View>
          <T weight="bold" size={13} color={colors.soft}>Total Uang Bersama</T>
          <T weight="display" size={32} money color={colors.yellow} adjustsFontSizeToFit numberOfLines={1}>{rupiah(summary.totalSharedBalance)}</T>
        </View>
        <View style={styles.split}>
          <T size={13} color={colors.soft}>Pengeluaran bersama</T>
          <T weight="bold" money>{rupiah(summary.totalSharedExpense)}</T>
        </View>
        <View style={[styles.net, { backgroundColor: summary.netDebt.netAmount > 0 ? colors.orange : colors.mint }]}>
          <T size={12} weight="bold" color={colors.ink}>Status patungan</T>
          <T weight="extrabold" color={colors.ink} money>{space.netDebtText}</T>
        </View>
        {paired ? (
          <View style={{ gap: 10 }}>
            <Button testID="couple-each-pays" label="Bayar Masing-Masing" icon={Plus} color={colors.mint} onPress={() => record('EACH_PAYS')} />
            <Button testID="couple-split" label="Catat Patungan" icon={Plus} onPress={() => record('TALANGI')} />
          </View>
        ) : null}
      </Card>

      <Card>
        <SectionTitle title="Belum Lunas" text="Hutang dan piutang dengan pasangan" />
        {obligations.length ? (
          <View style={{ gap: 10 }}>{obligations.map((tx) => <Obligation key={tx.id} tx={tx} userId={userId} spaceId={space.id} />)}</View>
        ) : <EmptyState title="Semua sudah lunas" text="Tidak ada patungan atau hutang yang tersisa." icon={CircleCheck} />}
      </Card>

      <Card>
        <SectionTitle title="Perbandingan Pengeluaran" text="Yang dibayar di awal dibanding porsi masing-masing" />
        <Comparison space={space} />
      </Card>

      <Card>
        <SectionTitle title="Dompet Bersama & Dibagikan" />
        {space.wallets.length ? (
          <View style={{ gap: 12 }}>
            {space.wallets.map((w) => (
              <View key={w.id} style={styles.row}>
                <WalletIcon icon={w.icon} type={w.type} />
                <View style={{ flex: 1 }}>
                  <T weight="bold" numberOfLines={1}>{w.name}</T>
                  <T size={12} color={colors.muted}>{w.type === 'SHARED' ? 'Dompet Bersama' : `Dibagikan ${w.userId === userId ? 'olehmu' : `oleh ${w.user?.name ?? 'pasangan'}`}`}</T>
                </View>
                <T weight="display" size={15} money>{rupiah(w.balance)}</T>
              </View>
            ))}
          </View>
        ) : <T color={colors.muted}>Belum ada dompet yang dibagikan. Aktifkan “Bagikan ke Pasangan” di tab Dompet.</T>}
      </Card>

      <Card>
        <SectionTitle title="Transaksi Bersama" />
        {space.transactions.length ? (
          <View style={{ gap: 10 }}>{space.transactions.map((tx) => <TransactionRow key={tx.id} tx={tx} showDate showAuthor onPress={setOpen} />)}</View>
        ) : <EmptyState title="Belum ada transaksi bersama" text="Catat patungan atau pakai Dompet Bersama untuk mulai." />}
      </Card>

      <LeaveSpace name={space.name} />
      <TransactionSheet tx={open} onClose={() => setOpen(null)} />
    </>
  );
}

function Members({ space, userId }: { space: CoupleSpace; userId: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await Clipboard.setStringAsync(space.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const invite = () => void Share.share({ message: `Gabung ke Ruang Pasangan "${space.name}" di UangKU pakai kode ${space.inviteCode}.` });
  const paired = space.members.length > 1;
  return (
    <Card color={colors.navy} pattern="topo" style={{ gap: 14 }}>
      <View style={styles.wrap}>
        {space.members.map((m) => (
          <View key={m.userId} style={styles.member}>
            <Avatar name={m.user.name} image={m.user.image} size={32} />
            <T weight="bold" size={13}>{m.user.name}{m.userId === userId ? ' (Kamu)' : ''}</T>
          </View>
        ))}
      </View>
      {paired ? null : <T size={13} color={colors.soft}>Menunggu pasangan bergabung. Kirim kode ini supaya kalian terhubung.</T>}
      <View style={styles.wrap}>
        <Button compact testID="invite-code" label={copied ? 'Kode disalin' : `Kode ${space.inviteCode}`} icon={copied ? Check : Copy} color={copied ? colors.mint : colors.cream} onPress={() => void copy()} />
        {paired ? null : <Button compact label="Kirim Undangan" icon={Share2} onPress={invite} />}
      </View>
    </Card>
  );
}

function Obligation({ tx, userId, spaceId }: { tx: Transaction; userId: string; spaceId: string }) {
  const action = settleActionFor(tx, userId, spaceId);
  return (
    <View style={styles.dark}>
      <View style={styles.split}>
        <T weight="bold" style={{ flex: 1 }} numberOfLines={2}>{tx.description}</T>
        <T weight="display" size={16} money>{rupiah(tx.amount)}</T>
      </View>
      <View style={styles.wrap}>
        <TypeBadge type={tx.type} />
        <DebtBadge status={tx.debtStatus} />
        <Badge label={`${tx.type === 'DEBT' ? 'Kepada' : 'Dari'} ${partyOf(tx) ?? 'pasangan'}`} color={colors.cream} />
      </View>
      {action ? <Button compact testID={`settle-${tx.id}`} label={action.label} icon={CircleCheck} color={colors.mint} onPress={() => openSettle(tx, action.mode)} /> : null}
    </View>
  );
}

const MEMBER_COLORS = [colors.yellow, colors.mint];

function Comparison({ space }: { space: CoupleSpace }) {
  const { paidByMember, effectiveShareByMember } = space.summary;
  const rows = space.members.map((m, i) => ({
    id: m.userId, name: m.user.name, color: MEMBER_COLORS[i % 2], paid: paidByMember[m.userId] ?? 0, share: effectiveShareByMember[m.userId] ?? 0,
  }));
  const max = Math.max(1, ...rows.flatMap((r) => [r.paid, r.share]));
  return (
    <View style={{ gap: 18 }}>
      {rows.map((r) => (
        <View key={r.id} style={{ gap: 8 }}>
          <T weight="bold">{r.name}</T>
          <Bar label="Dibayarkan" amount={r.paid} max={max} color={r.color} />
          <Bar label="Porsi beban" amount={r.share} max={max} color={colors.lavender} />
        </View>
      ))}
    </View>
  );
}

function Bar({ label, amount, max, color }: { label: string; amount: number; max: number; color: string }) {
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.split}>
        <T size={12} color={colors.muted}>{label}</T>
        <T size={12.5} weight="bold" money>{rupiah(amount)}</T>
      </View>
      <View style={styles.track}><View style={{ height: '100%', width: `${amount > 0 ? Math.max(4, (amount / max) * 100) : 0}%`, backgroundColor: color, borderRadius: 99 }} /></View>
    </View>
  );
}

function LeaveSpace({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const leave = useSave(() => api.post('/api/couple/leave'));
  return (
    <>
      <Button testID="couple-leave" label="Keluar dari Ruang Pasangan" icon={LogOut} color={colors.card} onPress={() => setOpen(true)} />
      <ConfirmSheet
        open={open}
        title="Keluar dari Ruang Pasangan?"
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button label="Batal" color={colors.cream} disabled={leave.isPending} style={{ flex: 1 }} onPress={() => setOpen(false)} />
            <Button testID="couple-leave-confirm" label="Arsipkan & Keluar" color={colors.orange} loading={leave.isPending} style={{ flex: 1 }} onPress={() => leave.mutate(undefined, { onSuccess: () => setOpen(false) })} />
          </>
        }
      >
        <T><T weight="bold">{name}</T> dipindahkan ke arsip dan hanya bisa dibaca, untuk kalian berdua.</T>
        <T color={colors.soft}>Riwayat transaksi tidak dihapus. Sisa hutang dan piutang masih bisa dilunasi secara manual.</T>
        <Notice tone="error" text={errorText(leave.error)} />
      </ConfirmSheet>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  split: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  member: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)' },
  paper: { gap: 8, padding: 13, borderRadius: 16, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.white },
  dark: { gap: 10, padding: 13, borderRadius: 18, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.canvas },
  net: { padding: 12, borderRadius: 16, borderWidth: 2, borderColor: colors.ink },
  track: { height: 14, borderRadius: 99, borderWidth: 2, borderColor: colors.ink, backgroundColor: '#2B2B34', overflow: 'hidden' },
});
