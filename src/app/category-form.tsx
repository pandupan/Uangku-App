import { useLocalSearchParams } from 'expo-router';

import { CategoryFormScreen } from '@/features/category-form';
import { useApp } from '@/lib/queries';
import type { Category } from '@/lib/types';

export default function CategoryFormRoute() {
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: Category['kind'] }>();
  const { categories } = useApp();
  const category = categories.find((item) => item.id === id);
  return <CategoryFormScreen key={category?.id} category={category} kind={kind} />;
}
