import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, ButtonRow, ChipGroup } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { DomainIcon } from '@/components/icons';
import { FormScreen, goBack } from '@/components/screen';
import { ConfirmSheet } from '@/components/sheet';
import { ColorField } from '@/components/swatches';
import { api } from '@/lib/api';
import { errorText, refreshAll, useSave } from '@/lib/queries';
import type { Category } from '@/lib/types';
import { colors } from '@/theme';

export const KINDS = [
  { value: 'EXPENSE', label: 'Pengeluaran', testID: 'category-kind-EXPENSE' },
  { value: 'INCOME', label: 'Pemasukan', testID: 'category-kind-INCOME' },
] as const;

const ICONS = {
  tag: 'Label', utensils: 'Makan', car: 'Kendaraan', 'shopping-bag': 'Belanja', receipt: 'Tagihan', 'gamepad-2': 'Hiburan', 'heart-pulse': 'Kesehatan',
  bank: 'Gedung', smartphone: 'HP dan pulsa', users: 'Keluarga', 'credit-card': 'Kartu', briefcase: 'Kerja', banknote: 'Uang', sparkles: 'Bonus',
  gift: 'Hadiah', 'trending-up': 'Investasi', wallet: 'Dompet', 'plus-circle': 'Tambahan', 'circle-ellipsis': 'Lainnya',
};

export type CategoryValues = Pick<Category, 'name' | 'kind' | 'icon' | 'color'>;

type Props = {
  category?: Category;
  kind?: Category['kind'];
  onClose?: () => void;
  /** Untuk kategori yang belum dibuat: isiannya dikembalikan, tidak dikirim ke server. */
  onDraftSave?: (values: CategoryValues) => void;
};

/** Tambah kategori, atau ubah dan hapus bila `category` diisi. */
export function CategoryFormScreen({ category, kind = 'EXPENSE', onClose = goBack, onDraftSave }: Props) {
  const [initial] = useState<CategoryValues>(() => ({ name: category?.name ?? '', kind: category?.kind ?? kind, icon: category?.icon ?? 'tag', color: category?.color ?? '#FFD54F' }));
  const [form, setForm] = useState(initial);
  const [confirming, setConfirming] = useState(false);
  const change = (changes: Partial<CategoryValues>) => {
    setForm((current) => ({ ...current, ...changes }));
    if (save.isError) save.reset();
  };
  const saved = !!category && !onDraftSave;
  const save = useSave(async () => {
    const values = { ...form, name: form.name.trim() };
    if (!values.name) throw new Error('Tulis nama kategorinya dulu ya.');
    if (onDraftSave) return onDraftSave(values);
    return category ? api.patch(`/api/categories/${category.id}`, values) : api.post('/api/categories', values);
  }, () => onDraftSave || onClose());

  return (
    <FormScreen
      testID="category-form"
      title={category ? 'Ubah kategori' : 'Kategori baru'}
      onClose={onClose}
      dirty={category ? (Object.keys(form) as (keyof CategoryValues)[]).some((key) => form[key] !== initial[key]) : form.name !== ''}
      locked={save.isPending}
      footer={
        <>
          <Notice text={errorText(save.error)} testID="category-form-error" />
          <ButtonRow>
            {saved ? <Button tone="danger" testID="category-delete-btn" label="Hapus" icon={Trash2} disabled={save.isPending} onPress={() => setConfirming(true)} /> : null}
            <Button fill tone="primary" testID="category-submit-btn" label="Simpan" loading={save.isPending} onPress={() => save.mutate()} />
          </ButtonRow>
        </>
      }
    >
      {saved ? null : <ChipGroup fill value={form.kind} onChange={(next) => change({ kind: next })} options={KINDS.map((option) => ({ ...option, testID: `category-form-${option.value}` }))} />}
      <Field label="Nama">
        <Input testID="category-name-input" maxLength={50} value={form.name} onChangeText={(name) => change({ name })} placeholder={form.kind === 'INCOME' ? 'Misalnya Freelance' : 'Misalnya Kopi'} />
      </Field>
      <Field label="Ikon">
        <View style={styles.icons}>
          {Object.entries(ICONS).map(([id, label]) => (
            <Pressable
              key={id}
              testID={`category-icon-${id}`}
              accessibilityRole="radio"
              accessibilityLabel={label}
              accessibilityState={{ checked: form.icon === id }}
              onPress={() => change({ icon: id })}
              style={[styles.icon, form.icon === id && { backgroundColor: form.color }]}
            >
              <DomainIcon name={id} color={form.icon === id ? colors.ink : colors.cream} />
            </Pressable>
          ))}
        </View>
      </Field>
      <ColorField value={form.color} onChange={(color) => change({ color })} />
      {category && confirming ? (
        <ConfirmSheet
          testID="category-delete-confirm-btn"
          title={`Hapus ${category.name}?`}
          text={['Catatan dan transaksi rutinnya tetap ada, tapi jadi tanpa kategori.', ...(category.kind === 'EXPENSE' ? ['Anggaran untuk kategori ini ikut terhapus.'] : [])]}
          confirmLabel="Hapus kategori"
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            await api.delete(`/api/categories/${category.id}`);
            void refreshAll();
            onClose();
          }}
        />
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  icon: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
});
