import { keepPreviousData, QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { api, ApiError } from './api';
import { useSession } from './auth';
import type { ActiveCouple, Budget, Category, CoupleResponse, Dashboard, Transaction, User, Wallet } from './types';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Kesalahan dari server (4xx) tidak akan berubah kalau diulang.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

export const useUserId = () => useSession().data?.user.id ?? '';

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get<{ user: User | null; linkedProviders?: string[] }>('/api/profile'),
  });
}

export function useWallets() {
  return useQuery({
    queryKey: ['wallets'],
    queryFn: () => api.get<{ wallets?: Wallet[]; partnerSharedWallets?: Wallet[] }>('/api/wallets'),
  });
}

/** Dompet aktif milik pengguna, untuk pilihan di formulir. */
export function useUsableWallets(): Wallet[] {
  const { data } = useWallets();
  return useMemo(() => (data?.wallets ?? []).filter((w) => !w.isArchived), [data]);
}

export function useCategories(): Category[] {
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<{ categories?: Category[] }>('/api/categories'),
  });
  return data?.categories ?? EMPTY;
}
const EMPTY: Category[] = [];

export function useBudgets(month: string) {
  return useQuery({
    queryKey: ['budgets', month],
    queryFn: () => api.get<{ budgets?: Budget[] }>(`/api/budgets?month=${encodeURIComponent(month)}`),
    placeholderData: keepPreviousData,
  });
}

export function useDashboard(month: string) {
  return useQuery({
    queryKey: ['dashboard', month],
    queryFn: () => api.get<Dashboard>(`/api/dashboard?month=${encodeURIComponent(month)}`),
    placeholderData: keepPreviousData,
  });
}

/** Satu transaksi untuk layar ubah dan pelunasan. */
export function useTransaction(id?: string) {
  return useQuery({
    queryKey: ['transaction', id],
    enabled: !!id,
    queryFn: async () => (await api.get<{ transaction: Transaction }>(`/api/transactions/${id}`)).transaction,
  });
}

/** Simpan transaksi yang sudah tampil di layar supaya layar berikutnya terbuka tanpa menunggu. */
export const rememberTransaction = (tx: Transaction) => queryClient.setQueryData(['transaction', tx.id], tx);

export function useTransactions(query: string) {
  return useQuery({
    queryKey: ['transactions', query],
    queryFn: () => api.get<{ transactions: Transaction[] }>(`/api/transactions?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function useCouple(month?: string) {
  return useQuery({
    queryKey: ['couple', month ?? 'current'],
    queryFn: () => api.get<CoupleResponse>(month ? `/api/couple?month=${encodeURIComponent(month)}` : '/api/couple'),
    placeholderData: keepPreviousData,
  });
}

/** Konfirmasi pelunasan yang menunggu jawaban pengguna ini. */
export const pendingFor = (items: Transaction[], userId: string) =>
  items.filter((tx) => tx.type === 'RECEIVABLE' && tx.userId === userId);

export function useActiveCouple(): ActiveCouple | null {
  const userId = useUserId();
  const { data } = useCouple();
  return useMemo(() => {
    const space = data?.activeSpace;
    if (!space || !userId) return null;
    const partner = space.members.find((m) => m.userId !== userId);
    const shared = space.wallets.filter((w) => w.userId !== userId && !w.isArchived);
    return {
      id: space.id,
      name: space.name,
      partnerId: partner?.userId ?? null,
      partnerName: partner?.user.name ?? null,
      partnerWallets: space.partnerWallets?.length ? space.partnerWallets : shared,
      pendingCount: pendingFor(space.pendingConfirmations, userId).length,
    };
  }, [data, userId]);
}

/**
 * Setiap perubahan bisa memengaruhi saldo, anggaran, dan ruang pasangan sekaligus,
 * jadi semua data dimuat ulang setelah berhasil.
 */
export function useSave<TInput, TResult = unknown>(mutationFn: (input: TInput) => Promise<TResult>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries() });
}

export const errorText = (error: unknown): string | null => {
  if (!error) return null;
  return error instanceof Error ? error.message : 'Terjadi kendala. Coba lagi sebentar.';
};
