import { useLocalSearchParams } from 'expo-router';
import { EyeOff, FileDown, LogOut, Settings2, Users, Wallet as WalletGlyph } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { CoupleArt } from '@/components/brand';
import { Button, IconButton, TextLink } from '@/components/button';
import { EmptyState, Loading, Notice } from '@/components/feedback';
import { MonthPicker } from '@/components/fields';
import { WalletIcon } from '@/components/icons';
import { Panel, SectionTitle, StickerCard } from '@/components/panel';
import { Screen } from '@/components/screen';
import { ConfirmSheet, Sheet } from '@/components/sheet';
import { Balance, T } from '@/components/text';
import { Bar } from '@/features/budgets';
import { SplitButtons } from '@/features/couple-view';
import { DebtList } from '@/features/debt-list';
import { InviteCard } from '@/features/invite';
import { PersonLine } from '@/features/person-line';
import { TransactionRow } from '@/features/transaction-row';
import { api } from '@/lib/api';
import { currentMonth, dayLabel, formatDate, monthLabel, rupiah } from '@/lib/format';
import { readInvite } from '@/lib/invite';
import { open } from '@/lib/nav';
import { errorText, refreshAll, useApp, useCouple } from '@/lib/queries';
import { isWaitingForMe } from '@/lib/settlement';
import { setCoupleMode } from '@/lib/store';
import type { CoupleSpace, Transaction } from '@/lib/types';
import { WALLET_TYPES } from '@/lib/wallet-logos';
import { colors } from '@/theme';

const FIRST_TRANSACTIONS = 15;

export default function CoupleScreen() {
  const { join } = useLocalSearchParams<{ join?: string }>();
  const invited = readInvite(join ?? '', 'join');
  const { userId, coupleMode } = useApp();
  const [month, setMonth] = useState(currentMonth);
  const { data, error, refetch } = useCouple(month);
  const space = data?.activeSpace;

  if (!data || !userId) {
    return <Screen back title="Berdua">{error ? <Notice text={errorText(error)} onRetry={() => void refetch()} /> : <Loading height={360} />}</Screen>;
  }
  if (!space) return <Screen back title="Berdua"><Introduction invited={invited} /></Screen>;
  if (!coupleMode) {
    return (
      <Screen back title="Berdua">
        <EmptyState testID="couple-mode-off" title="Tampilan berdua sedang mati" text={`${space.name} dan semua catatannya masih tersimpan.`}>
          <Button tone="primary" testID="couple-mode-on-btn" label="Nyalakan lagi" onPress={() => setCoupleMode(userId, true)} />
        </EmptyState>
      </Screen>
    );
  }
  return (
    <SpaceView
      space={space}
      month={month}
      picker={<MonthPicker month={month} onChange={setMonth} />}
      otherInvite={invited !== '' && invited !== space.inviteCode}
      error={errorText(error)}
    />
  );
}

/** Perkenalan fitur berdua: buat ruang untuk mengundang, atau gabung dengan kode. */
function Introduction({ invited }: { invited: string }) {
  const benefits = [
    { icon: Users, text: 'Bagi pengeluaran tanpa hitung manual' },
    { icon: WalletGlyph, text: 'Punya satu Dompet Bersama' },
    { icon: EyeOff, text: 'Saldo dompet pribadimu tetap tidak terlihat, kecuali kamu bagikan' },
  ];
  return (
    <StickerCard color={colors.plum} testID="couple-empty-state" style={{ gap: 20, paddingVertical: 26 }}>
      <View style={{ alignItems: 'center', gap: 12 }}>
        <CoupleArt width={144} />
        <T weight="display" size={26} center>{invited ? 'Kamu diundang berdua' : 'Kelola uang berdua'}</T>
      </View>
      <View style={{ gap: 14 }}>
        {benefits.map(({ icon: Icon, text }) => (
          <View key={text} style={styles.row}>
            <Icon size={24} color={colors.yellow} />
            <T style={{ flex: 1 }}>{text}</T>
          </View>
        ))}
      </View>
      <View style={{ gap: 12 }}>
        {invited ? (
          <Button tone="primary" testID="couple-join-open-btn" label="Gabung sekarang" onPress={() => open({ pathname: '/couple-form', params: { join: invited } })} />
        ) : (
          <>
            <Button tone="primary" testID="couple-create-open-btn" label="Undang pasangan" onPress={() => open('/couple-form')} />
            <Button testID="couple-join-open-btn" label="Aku punya kode" onPress={() => open({ pathname: '/couple-form', params: { join: '' } })} />
          </>
        )}
      </View>
    </StickerCard>
  );
}

type SpaceProps = { space: CoupleSpace; month: string; picker: ReactNode; /** Undangan ruang lain, padahal sudah punya ruang. */ otherInvite: boolean; error: string | null };

function SpaceView({ space, month, picker, otherInvite, error }: SpaceProps) {
  const { userId } = useApp();
  const [settings, setSettings] = useState(false);
  const partner = space.members.find((member) => member.userId !== userId);
  const toCheck = space.unsettledObligations.filter(isWaitingForMe);
  const debts = space.unsettledObligations.filter((tx) => !isWaitingForMe(tx));
  return (
    <Screen
      back
      title={space.name}
      testID="couple-page"
      actions={<>{picker}<IconButton testID="couple-settings-btn" icon={Settings2} label="Atur Ruang Pasangan" onPress={() => setSettings(true)} /></>}
    >
      <Notice text={error} />
      {otherInvite ? <Notice tone="info" text="Kamu sudah punya Ruang Pasangan. Akhiri dulu yang ini kalau mau bergabung ke ruang lain." /> : null}
      {partner ? null : (
        <Panel title="Kirim kode ini ke pasanganmu" testID="couple-waiting">
          <InviteCard kind="join" primary code={space.inviteCode} shareText={`Gabung ke Ruang Pasangan "${space.name}" di UangKU pakai kode ${space.inviteCode}.`} />
        </Panel>
      )}
      <Summary space={space} month={month} />
      {partner ? (
        <>
          {toCheck.length > 0 ? <Panel title="Perlu kamu cek" color={colors.plum} testID="couple-to-check"><DebtList debts={toCheck} /></Panel> : null}
          <SplitButtons />
          {debts.length > 0 ? <Panel title="Belum lunas" testID="couple-obligations"><DebtList debts={debts} /></Panel> : null}
          <Panel title="Siapa bayar berapa?" testID="couple-comparison"><Comparison space={space} /></Panel>
        </>
      ) : null}
      <SharedWallets space={space} />
      <SharedTransactions key={month} transactions={space.transactions} />
      {settings ? <SpaceSheet space={space} month={month} onClose={() => setSettings(false)} /> : null}
    </Screen>
  );
}

/** Uang bersama, pengeluaran bulan ini, dan selisih hutang berdua. */
function Summary({ space: { members, summary }, month }: { space: CoupleSpace; month: string }) {
  const { userId } = useApp();
  const { netDebt, totalSharedBalance, totalSharedExpense } = summary;
  const partner = members.find((member) => member.userId !== userId)?.user.name;
  const iOwe = netDebt.debtorUserId === userId;
  return (
    <StickerCard color={colors.plum}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <T color={colors.soft}>Uang bersama</T>
          <Balance weight="display" size={29} fit color={colors.yellow} value={totalSharedBalance} testID="couple-total-shared-balance" />
          <T color={colors.soft}>Keluar {monthLabel(month)} <T weight="bold" money testID="couple-total-shared-expense">{rupiah(totalSharedExpense)}</T></T>
        </View>
        <CoupleArt width={80} />
      </View>
      {partner ? (
        <View style={[styles.net, { backgroundColor: iOwe ? colors.lavender : colors.mint }]}>
          <T weight="bold" color={colors.ink} money testID="couple-net-debt-text">
            {netDebt.netAmount === 0 ? 'Kalian impas' : `${iOwe ? `Kamu perlu bayar ${partner}` : `${partner} perlu bayar kamu`} ${rupiah(netDebt.netAmount)}`}
          </T>
        </View>
      ) : null}
    </StickerCard>
  );
}

/** Siapa membayar di awal dan berapa porsi sebenarnya, per orang. */
function Comparison({ space: { members, summary } }: { space: CoupleSpace }) {
  const { userId } = useApp();
  const people = members.map((member) => ({
    id: member.userId,
    name: member.userId === userId ? 'Kamu' : member.user.name,
    bars: [
      { label: 'Dibayar di awal', amount: summary.paidByMember[member.userId] ?? 0, color: member.userId === userId ? colors.yellow : colors.mint },
      { label: 'Porsi sebenarnya', amount: summary.effectiveShareByMember[member.userId] ?? 0, color: colors.lavender },
    ],
  }));
  const max = Math.max(1, ...people.flatMap(({ bars }) => bars.map((bar) => bar.amount)));
  return (
    <View style={{ gap: 16 }}>
      {people.map(({ id, name, bars }) => (
        <View key={id} style={{ gap: 6 }}>
          <T weight="bold">{name}</T>
          {bars.map(({ label, amount, color }) => (
            <View key={label}>
              <View style={styles.between}>
                <T size={14} color={colors.soft}>{label}</T>
                <T size={14} weight="bold" money>{rupiah(amount)}</T>
              </View>
              <Bar share={amount / max} color={color} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function SharedWallets({ space: { wallets, members } }: { space: CoupleSpace }) {
  const { userId } = useApp();
  const owner = (id: string) => (id === userId ? 'kamu' : (members.find((member) => member.userId === id)?.user.name ?? 'pasangan'));
  return (
    <Panel title="Dompet yang dibagikan" testID="couple-wallets" action={<TextLink label="Atur" onPress={() => open('/wallets')} />}>
      {wallets.length === 0 ? <T color={colors.muted}>Belum ada. Bagikan dompetmu dari menu Dompet.</T> : null}
      {wallets.map(({ id, name, icon, type, balance, userId: ownerId }) => (
        <View key={id} style={[styles.row, { minHeight: 58 }]}>
          <WalletIcon icon={icon} type={type} />
          <View style={{ flex: 1 }}>
            <T weight="bold">{name}</T>
            <T size={14} color={colors.muted}>{type === 'SHARED' ? 'Milik kalian berdua' : `${WALLET_TYPES[type].label}, dibagikan ${owner(ownerId)}`}</T>
          </View>
          <Balance weight="bold" value={balance} />
        </View>
      ))}
    </Panel>
  );
}

function describeShared(tx: Transaction, userId: string): string {
  const day = dayLabel(tx.date);
  if (tx.debtStatus === 'SETTLED') return `${day}, sudah lunas`;
  const recorder = tx.userId === userId ? 'kamu' : (tx.user?.name ?? 'pasangan');
  if (tx.splitMode === 'EACH_PAYS') return `${day}, bayar sendiri-sendiri, dicatat ${recorder}`;
  return [`${day}, ${tx.type === 'EXPENSE' ? 'dibayar' : 'dicatat'} ${recorder}`, tx.wallet?.name].filter(Boolean).join(', ');
}

/** Catatan bulan ini. Hutang yang belum lunas tidak diulang karena sudah ada di atasnya. */
function SharedTransactions({ transactions }: { transactions: Transaction[] }) {
  const { userId } = useApp();
  const [showAll, setShowAll] = useState(false);
  const items = transactions.filter((tx) => !tx.debtStatus || tx.debtStatus === 'SETTLED');
  const visible = showAll ? items : items.slice(0, FIRST_TRANSACTIONS);
  return (
    <View testID="couple-transactions">
      <SectionTitle title="Catatan berdua" />
      {items.length === 0 ? <EmptyState title="Belum ada catatan" text="Patungan dan isi Dompet Bersama bulan ini muncul di sini." /> : null}
      {visible.map((tx) => <TransactionRow key={tx.id} tx={tx} note={describeShared(tx, userId)} />)}
      {visible.length < items.length ? <Button testID="couple-show-all-btn" label={`Lihat semua (${items.length})`} onPress={() => setShowAll(true)} /> : null}
    </View>
  );
}

/** Pengaturan ruang: anggota, unduh laporan, dan akhiri ruang. */
function SpaceSheet({ space, month, onClose }: { space: CoupleSpace; month: string; onClose: () => void }) {
  const { userId } = useApp();
  const [ending, setEnding] = useState(false);
  if (ending) {
    return (
      <ConfirmSheet
        testID="couple-unpair-confirm-btn"
        title="Akhiri Ruang Pasangan?"
        text={[
          'Ruang ini hilang untuk kalian berdua dan tidak bisa dibuka lagi. Unduh laporannya dulu bila perlu.',
          'Semua catatan dan saldo tetap ada di akun masing-masing.',
          'Dompet Bersama menjadi dompet pribadi milik pembuatnya.',
          'Hutang yang belum lunas tetap tercatat, tetapi masing-masing harus melunasinya sendiri.',
        ]}
        confirmLabel="Akhiri"
        onClose={() => setEnding(false)}
        onConfirm={async () => {
          await api.post('/api/couple/leave');
          setCoupleMode(userId, false);
          onClose();
          void refreshAll();
        }}
      />
    );
  }
  return (
    <Sheet title={space.name} testID="couple-space-sheet" onClose={onClose}>
      <View>
        {space.members.map(({ userId: id, user, role, joinedAt }) => (
          <PersonLine key={id} name={id === userId ? `${user.name} (kamu)` : user.name} image={user.image} note={`${role === 'OWNER' ? 'Membuat ruang' : 'Bergabung'} ${formatDate(joinedAt)}`} />
        ))}
      </View>
      <View style={styles.between}>
        <T color={colors.soft}>Kode undangan</T>
        <T weight="bold" selectable testID="couple-space-code" style={{ letterSpacing: 1 }}>{space.inviteCode}</T>
      </View>
      <Button
        testID="couple-export-btn"
        label="Unduh laporan berdua"
        icon={FileDown}
        onPress={() => {
          onClose();
          open({ pathname: '/export', params: { month, scope: 'couple' } });
        }}
      />
      <Button tone="danger" testID="couple-unpair-open-btn" label="Akhiri Ruang Pasangan" icon={LogOut} onPress={() => setEnding(true)} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  between: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 },
  net: { borderRadius: 16, borderWidth: 2, borderColor: colors.ink, paddingHorizontal: 16, paddingVertical: 12, marginTop: 14 },
});
