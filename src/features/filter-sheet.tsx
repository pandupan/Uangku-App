import { useState } from 'react';

import { Button, ButtonRow } from '@/components/button';
import { Choice, Toggle } from '@/components/fields';
import { WalletIcon } from '@/components/icons';
import { Sheet } from '@/components/sheet';
import { createFilters, type Filters } from '@/lib/filters';
import { DEBT_STATUS } from '@/lib/labels';
import { useApp, useFriends } from '@/lib/queries';
import type { Category } from '@/lib/types';

const ANY = { value: '', label: 'Semua' };

/** "Lainnya" ada di pemasukan dan pengeluaran, jadi yang kembar diberi keterangan. */
export function categoryLabel({ kind, name }: Category, categories: Category[]): string {
  const hasTwin = categories.some((other) => other.name === name && other.kind !== kind);
  return hasTwin ? `${name} (${kind === 'INCOME' ? 'masuk' : 'keluar'})` : name;
}

type SheetFilters = Pick<Filters, 'walletId' | 'categoryId' | 'debtStatus' | 'friendId' | 'coupleOnly'>;

export function FilterSheet({ filters, onApply, onClose }: { filters: Filters; onApply: (changes: SheetFilters) => void; onClose: () => void }) {
  const { categories, couple, coupleMode, wallets } = useApp();
  const { data } = useFriends();
  const pick = ({ walletId, categoryId, debtStatus, friendId, coupleOnly }: Filters): SheetFilters => ({ walletId, categoryId, debtStatus, friendId, coupleOnly });
  const [draft, setDraft] = useState(pick(filters));
  const usable = categories.filter(({ kind }) => (filters.type !== 'INCOME' && filters.type !== 'EXPENSE') || kind === filters.type);
  const apply = (changes: SheetFilters) => {
    onApply(changes);
    onClose();
  };
  const field = (name: 'walletId' | 'categoryId' | 'debtStatus' | 'friendId') => ({
    testID: `filter-${name}`,
    value: draft[name],
    onChange: (value: string) => setDraft({ ...draft, [name]: value }),
  });
  return (
    <Sheet
      testID="filter-sheet"
      title="Saring catatan"
      onClose={onClose}
      footer={
        <ButtonRow>
          <Button fill testID="filter-reset-btn" label="Hapus saringan" onPress={() => apply(pick(createFilters()))} />
          <Button fill tone="primary" testID="filter-apply-btn" label="Tampilkan" onPress={() => apply(draft)} />
        </ButtonRow>
      }
    >
      <Choice {...field('walletId')} label="Dompet" options={[ANY, ...wallets.map(({ id, name, icon, type }) => ({ value: id, label: name, icon: <WalletIcon icon={icon} type={type} size="xs" /> }))]} />
      <Choice {...field('categoryId')} label="Kategori" maxChips={16} options={[ANY, ...usable.map((category) => ({ value: category.id, label: categoryLabel(category, usable) }))]} />
      <Choice {...field('debtStatus')} label="Hutang dan piutang" options={[ANY, ...Object.entries(DEBT_STATUS).map(([value, label]) => ({ value, label }))]} />
      {data?.friends.length ? <Choice {...field('friendId')} label="Teman" options={[ANY, ...data.friends.map(({ user }) => ({ value: user.id, label: user.name }))]} /> : null}
      {couple && coupleMode ? <Toggle testID="filter-couple-only" label="Hanya catatan berdua" value={draft.coupleOnly} onChange={(coupleOnly) => setDraft({ ...draft, coupleOnly })} /> : null}
    </Sheet>
  );
}
