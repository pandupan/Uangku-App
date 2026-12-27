import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { FormScreen, goBack } from '@/components/screen';
import { Swatches } from '@/components/swatches';
import { api } from '@/lib/api';
import { errorText, useSave } from '@/lib/queries';
import type { CategoryKind } from '@/lib/types';
import { colors } from '@/theme';

export default function CategoryScreen() {
  const params = useLocalSearchParams<{ kind?: CategoryKind }>();
  const [kind, setKind] = useState<CategoryKind>(params.kind === 'INCOME' ? 'INCOME' : 'EXPENSE');
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(kind === 'INCOME' ? colors.mint : colors.orange);
  const [problem, setProblem] = useState<string | null>(null);
  const save = useSave(() => api.post('/api/categories', { name: name.trim(), kind, color, icon: kind === 'INCOME' ? 'gift' : 'tag' }));
  const submit = () => {
    const invalid = name.trim() ? null : 'Nama kategori wajib diisi.';
    setProblem(invalid);
    if (!invalid) save.mutate(undefined, { onSuccess: goBack });
  };
  return (
    <FormScreen
      back
      title="Tambah Kategori"
      footer={
        <>
          <Notice tone="error" text={problem ?? errorText(save.error)} />
          <Button testID="category-save" label="Simpan Kategori" loading={save.isPending} onPress={submit} />
        </>
      }
    >
      <Field label="Jenis">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Pengeluaran" selected={kind === 'EXPENSE'} onPress={() => setKind('EXPENSE')} />
          <Chip label="Pemasukan" selected={kind === 'INCOME'} onPress={() => setKind('INCOME')} />
        </View>
      </Field>
      <Field label="Nama Kategori"><Input testID="category-name" value={name} onChangeText={setName} placeholder="Mis. Ngopi, Freelance, Olahraga" maxLength={50} /></Field>
      <Field label="Warna"><Swatches value={color} onChange={setColor} /></Field>
    </FormScreen>
  );
}
