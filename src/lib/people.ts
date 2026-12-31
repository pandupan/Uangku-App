import { rupiah } from './format';
import { counterpartyName } from './settlement';
import type { FriendsResponse, Person, Transaction } from './types';

/** Teman, atau orang yang sudah bukan teman tetapi hutangnya belum lunas. */
export type PersonDebts = Person & {
  code: string | null;
  debts: Transaction[];
  /** `null` berarti sudah bukan teman. */
  friendshipId: string | null;
};

export const sumDebts = (debts: Transaction[], type: 'DEBT' | 'RECEIVABLE') =>
  debts.reduce((sum, tx) => (tx.type === type ? sum + tx.amount : sum), 0);

export function describeBalance(debts: Transaction[]): string {
  const net = sumDebts(debts, 'RECEIVABLE') - sumDebts(debts, 'DEBT');
  if (net > 0) return `Perlu bayar kamu ${rupiah(net)}`;
  if (net < 0) {
    const allPaid = debts.every((tx) => tx.type === 'DEBT' && tx.debtStatus === 'PENDING_CONFIRMATION');
    return allPaid ? `Sudah kamu bayar ${rupiah(-net)}, menunggu dicek` : `Kamu perlu bayar ${rupiah(-net)}`;
  }
  return debts.length > 0 ? `Impas, ${debts.length} catatan belum lunas` : 'Tidak ada hutang';
}

/** Yang masih punya hutang piutang di atas, sisanya sesuai urutan dari server. */
export function listPeople({ friends, unsettledDebts = [] }: FriendsResponse): PersonDebts[] {
  const people = new Map<string, PersonDebts>();
  for (const { friendshipId, user } of friends) {
    people.set(user.id, { id: user.id, name: user.name, image: user.image, code: user.friendCode, friendshipId, debts: [] });
  }
  for (const tx of unsettledDebts) {
    const id = tx.counterpartyUserId;
    if (!id) continue;
    const person = people.get(id) ?? {
      id, name: counterpartyName(tx) ?? 'Teman', image: tx.counterpartyUser?.image ?? null, code: null, friendshipId: null, debts: [],
    };
    person.debts.push(tx);
    people.set(id, person);
  }
  return [...people.values()].sort((a, b) => Number(b.debts.length > 0) - Number(a.debts.length > 0));
}
