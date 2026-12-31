import { Redirect, useLocalSearchParams } from 'expo-router';
import { ChevronRight, UserMinus, UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, ButtonRow, IconButton, TextLink } from '@/components/button';
import { EmptyState, Loading, Notice } from '@/components/feedback';
import { Panel } from '@/components/panel';
import { Screen } from '@/components/screen';
import { ConfirmSheet, Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { DebtList } from '@/features/debt-list';
import { InviteCard } from '@/features/invite';
import { PersonLine } from '@/features/person-line';
import { api } from '@/lib/api';
import { rupiah } from '@/lib/format';
import { open, openForm } from '@/lib/nav';
import { describeBalance, listPeople, sumDebts, type PersonDebts } from '@/lib/people';
import { errorText, refreshAll, useApp, useFriends, useSave } from '@/lib/queries';
import { isWaitingForMe } from '@/lib/settlement';
import type { FriendsResponse } from '@/lib/types';
import { colors } from '@/theme';

export default function FriendsScreen() {
  const { add } = useLocalSearchParams<{ add?: string }>();
  const { data, error, refetch } = useFriends();
  const [openId, setOpenId] = useState<string | null>(null);
  // Tautan undangan dari web dan QR memakai alamat ini.
  if (add) return <Redirect href={{ pathname: '/friend-add', params: { code: add } }} />;

  const people = data ? listPeople(data) : [];
  const person = people.find(({ id }) => id === openId);
  return (
    <Screen back title="Teman" testID="friends-page" actions={<Button tone="primary" testID="friends-add-btn" label="Tambah" icon={UserPlus} onPress={() => open('/friend-add')} />}>
      <Notice text={errorText(error)} onRetry={() => void refetch()} />
      {data ? (
        <>
          <Attention data={data} />
          <Panel testID="friends-list" title={data.friends.length > 0 ? `${data.friends.length} teman` : undefined}>
            <DebtTotals data={data} />
            {people.length === 0 ? <EmptyState title="Belum ada teman" text="Hutang piutang dengan teman tercatat di dua akun sekaligus. Tambah lewat kodenya, atau bagikan kodemu." /> : null}
            {people.map(({ id, name, image, debts }) => (
              <Pressable key={id} testID={`friend-card-${id}`} accessibilityRole="button" onPress={() => setOpenId(id)} style={({ pressed }) => [{ borderRadius: 16 }, pressed && { backgroundColor: colors.raised }]}>
                <PersonLine name={name} image={image} note={describeBalance(debts)} noteColor={debts.length > 0 ? colors.yellow : undefined}>
                  <ChevronRight size={20} color={colors.muted} />
                </PersonLine>
              </Pressable>
            ))}
          </Panel>
          <Panel title="Kode kamu"><InviteCard kind="add" code={data.myFriendCode} shareText={`Tambahkan aku sebagai teman di UangKU. Kodeku ${data.myFriendCode}.`} /></Panel>
          <SentRequests data={data} />
        </>
      ) : error ? null : (
        <Loading height={360} />
      )}
      {person ? <PersonSheet person={person} onClose={() => setOpenId(null)} /> : null}
    </Screen>
  );
}

/** Permintaan teman dan pelunasan yang menunggu jawaban pengguna ini. */
function Attention({ data }: { data: FriendsResponse }) {
  const toCheck = data.unsettledDebts?.filter(isWaitingForMe) ?? [];
  const answer = useSave(({ id, action }: { id: string; action: 'ACCEPT' | 'REJECT' }) => api.patch(`/api/friends/${id}`, { action }));
  if (data.incomingRequests.length + toCheck.length === 0) return <Notice text={errorText(answer.error)} />;
  return (
    <Panel title="Perlu kamu cek" color={colors.plum} testID="friends-attention">
      {data.incomingRequests.map(({ friendshipId, user }) => (
        <PersonLine key={friendshipId} testID={`friends-incoming-${friendshipId}`} name={user.name} image={user.image} note="Ingin berteman denganmu">
          <View style={{ flexDirection: 'row', gap: 8, marginLeft: 'auto' }}>
            <Button testID="friends-reject-btn" label="Tolak" disabled={answer.isPending} onPress={() => answer.mutate({ id: friendshipId, action: 'REJECT' })} />
            <Button tone="mint" testID="friends-accept-btn" label="Terima" disabled={answer.isPending} onPress={() => answer.mutate({ id: friendshipId, action: 'ACCEPT' })} />
          </View>
        </PersonLine>
      ))}
      <DebtList debts={toCheck} />
      <Notice text={errorText(answer.error)} />
    </Panel>
  );
}

function DebtTotals({ data: { unsettledDebts = [] } }: { data: FriendsResponse }) {
  if (unsettledDebts.length === 0) return null;
  return (
    <View style={styles.totals} testID="friends-totals">
      {([['Uangmu di teman', 'RECEIVABLE'], ['Hutangmu ke teman', 'DEBT']] as const).map(([label, type]) => (
        <View key={type} style={{ flex: 1 }}>
          <T size={14} color={colors.soft}>{label}</T>
          <T weight="display" size={20} fit money>{rupiah(sumDebts(unsettledDebts, type))}</T>
        </View>
      ))}
    </View>
  );
}

function SentRequests({ data }: { data: FriendsResponse }) {
  const cancel = useSave((id: string) => api.delete(`/api/friends/${id}`));
  if (data.outgoingRequests.length === 0) return <Notice text={errorText(cancel.error)} />;
  return (
    <Panel title="Menunggu diterima" testID="friends-sent">
      {data.outgoingRequests.map(({ friendshipId, user }) => (
        <PersonLine key={friendshipId} testID={`friends-outgoing-${friendshipId}`} name={user.name} image={user.image} note={user.friendCode}>
          <Button testID="friends-cancel-btn" label="Batalkan" disabled={cancel.isPending} onPress={() => cancel.mutate(friendshipId)} />
        </PersonLine>
      ))}
      <Notice text={errorText(cancel.error)} />
    </Panel>
  );
}

/** Semua urusan dengan satu teman: hutang piutang, catat baru, dan hapus. */
function PersonSheet({ person, onClose }: { person: PersonDebts; onClose: () => void }) {
  const { couple } = useApp();
  const [removing, setRemoving] = useState(false);
  const { id, name, image, code, debts, friendshipId } = person;
  const owedToMe = sumDebts(debts, 'RECEIVABLE');
  const owedByMe = sumDebts(debts, 'DEBT');
  const record = (type: 'DEBT' | 'RECEIVABLE') => {
    onClose();
    openForm({ type, counterpartyUserId: id, counterpartyName: name });
  };
  if (removing) {
    return (
      <ConfirmSheet
        testID="friends-remove-confirm-btn"
        title="Hapus teman ini?"
        text={[`${name} hilang dari daftar temanmu, dan kamu hilang dari daftarnya. Catatan hutang yang sudah ada tetap tersimpan.`]}
        confirmLabel="Hapus"
        onClose={() => setRemoving(false)}
        onConfirm={async () => {
          await api.delete(`/api/friends/${friendshipId}`);
          onClose();
          void refreshAll();
        }}
      />
    );
  }
  return (
    <Sheet
      testID="friend-sheet"
      title={name}
      onClose={onClose}
      footer={
        friendshipId ? (
          <ButtonRow>
            <Button fill testID="friends-record-debt-btn" label="Dia pinjam uangku" onPress={() => record('RECEIVABLE')} />
            <Button fill testID="friends-record-owe-btn" label="Aku pinjam uangnya" onPress={() => record('DEBT')} />
          </ButtonRow>
        ) : null
      }
    >
      <PersonLine name={name} title={describeBalance(debts)} image={image} note={code ? `Kode ${code}` : 'Kalian sudah tidak berteman'}>
        {friendshipId ? <IconButton testID="friends-remove-btn" icon={UserMinus} label={`Hapus ${name} dari teman`} color={colors.coral} onPress={() => setRemoving(true)} /> : null}
      </PersonLine>
      {owedToMe > 0 && owedByMe > 0 ? <T color={colors.soft} money>Dia berhutang {rupiah(owedToMe)}, kamu berhutang {rupiah(owedByMe)}.</T> : null}
      <DebtList debts={debts} onLeave={onClose} />
      {couple?.partnerId === id ? (
        <TextLink
          label="Hutang kalian yang baru tercatat di Berdua"
          onPress={() => {
            onClose();
            open('/couple');
          }}
        />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: 'row', gap: 16, borderBottomWidth: 1, borderColor: colors.line, paddingBottom: 14, marginBottom: 10 },
});
