import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

/** Tarik untuk memuat ulang: menyegarkan semua data yang sedang tampil. */
export function useRefresh() {
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await client.invalidateQueries();
    setRefreshing(false);
  };
  return { refreshing, onRefresh: () => void onRefresh() };
}
