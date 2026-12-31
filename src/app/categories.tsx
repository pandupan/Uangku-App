import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, ChipGroup } from '@/components/button';
import { EmptyState, Loading } from '@/components/feedback';
import { IconBox } from '@/components/icons';
import { Screen } from '@/components/screen';
import { T } from '@/components/text';
import { KINDS } from '@/features/category-form';
import { open } from '@/lib/nav';
import { useApp } from '@/lib/queries';
import type { Category } from '@/lib/types';
import { colors } from '@/theme';

export default function CategoriesScreen() {
  const { categories, user } = useApp();
  const [kind, setKind] = useState<Category['kind']>('EXPENSE');
  const shown = categories.filter((category) => category.kind === kind);
  return (
    <Screen
      back
      title="Kategori"
      testID="categories-page"
      actions={<Button tone="primary" testID="categories-add-btn" label="Tambah" icon={Plus} disabled={!user} onPress={() => open({ pathname: '/category-form', params: { kind } })} />}
    >
      <ChipGroup fill value={kind} onChange={setKind} options={KINDS} />
      {user ? null : <Loading />}
      {user && shown.length === 0 ? <EmptyState title="Belum ada kategori" text="Tambah satu supaya catatanmu lebih rapi." /> : null}
      <View>
        {shown.map(({ id, name, icon, color }) => (
          <Pressable key={id} testID={`category-row-${id}`} accessibilityRole="button" onPress={() => open({ pathname: '/category-form', params: { id } })} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.card }]}>
            <IconBox name={icon} color={colors.ink} background={color} />
            <T weight="bold" style={{ flex: 1 }}>{name}</T>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, borderRadius: 16 } });
