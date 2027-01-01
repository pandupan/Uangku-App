import { keepPreviousData, QueryClient, useInfiniteQuery, useMutation, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';

import { api, ApiError } from './api';
import { currentMonth, today } from './format';
import { jsonFile } from './storage';
import { usePrefs } from './store';
import type { CoupleInfo, CoupleSpace, Dashboard, FriendsResponse, Recurring, Transaction, TransactionPage, User, Wallet } from './types';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Tanpa internet tetap dicoba, supaya pesannya muncul dan bukan menunggu tanpa akhir.
      networkMode: 'always',
      refetchOnReconnect: true,
      // Kesalahan dari server (4xx) tidak akan berubah kalau diulang.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
    mutations: { networkMode: 'always' },
  },
});

/** Beranda terakhir, supaya aplikasi langsung berisi saat dibuka sementara data baru dimuat. */
const homeFile = jsonFile<Dashboard>('beranda', 'cache');

export function restoreHome(userId: string) {
  const saved = homeFile.read();
  if (saved?.user.id === userId && saved.month === currentMonth()) {
    queryClient.setQueryData(['dashboard', saved.month], saved, { updatedAt: 1 });
  }
}

/** Data satu akun tidak boleh terlihat oleh akun berikutnya. */
export function forgetEverything() {
  queryClient.clear();
  homeFile.remove();
}

/** Hapus cache data lama lalu muat ulang query yang aktif setelah reset data akun. */
export async function resetCachedData() {
  homeFile.remove();
  queryClient.removeQueries({ type: 'inactive' });
  await queryClient.resetQueries({ type: 'active' });
}

export function useDashboard(month: string) {
  return useQuery({
    queryKey: ['dashboard', month],
    queryFn: async () => {
      const data = await api.get<Dashboard>(`/api/dashboard?month=${month}`);
      if (month === currentMonth()) homeFile.write(data);
      return data;
    },
    placeholderData: keepPreviousData,
  });
}

function toCouple({ couple }: Dashboard): CoupleInfo | null {
  if (!couple.hasActiveSpace || !couple.spaceId) return null;
  return {
    id: couple.spaceId,
    name: couple.spaceName ?? 'Ruang Pasangan',
    partnerId: couple.partnerId ?? null,
    partnerName: couple.partnerName ?? null,
    partnerWallets: couple.partnerWallets ?? [],
  };
}

const NO_WALLETS: Wallet[] = [];
const NO_CATEGORIES: Dashboard['categories'] = [];

/** Yang dipakai hampir semua layar. Semuanya datang dari satu permintaan, yaitu data Beranda bulan ini. */
export function useApp() {
  const { data } = useDashboard(currentMonth());
  const { coupleMode } = usePrefs();
  const user = data?.user ?? null;
  const couple = data ? toCouple(data) : null;
  return {
    user,
    userId: user?.id ?? '',
    wallets: data?.wallets ?? NO_WALLETS,
    categories: data?.categories ?? NO_CATEGORIES,
    /** Ruang Pasangan yang aktif, terlepas dari Mode Pasangan ditampilkan atau tidak. */
    couple,
    coupleMode: (user && coupleMode[user.id]) ?? couple !== null,
    /** Pelunasan dari pasangan yang menunggu dicek. */
    couplePending: data?.couple.pendingConfirmationsCount ?? 0,
    friendRequests: data?.pendingFriendRequestsCount ?? 0,
  };
}

const useGet = <T,>(key: string[], path: string, enabled = true): UseQueryResult<T> =>
  useQuery({ queryKey: key, queryFn: () => api.get<T>(path), placeholderData: keepPreviousData, enabled });

export const useWallets = () => useGet<{ wallets: Wallet[]; archivedWallets?: Wallet[]; partnerSharedWallets?: Wallet[] }>(['wallets'], '/api/wallets');
export const useFriends = (enabled = true) => useGet<FriendsResponse>(['friends'], '/api/friends', enabled);
export const useCouple = (month: string) => useGet<{ activeSpace: CoupleSpace | null }>(['couple', month], `/api/couple?month=${month}`);
export const useRecurring = (enabled = true) => useGet<{ items: Recurring[] }>(['recurring'], '/api/recurring', enabled);
export const useProfile = () => useGet<{ user: User; linkedProviders?: string[] }>(['profile'], '/api/profile');

/** Satu transaksi untuk layar ubah dan pelunasan. */
export const useTransaction = (id = '') => useGet<{ transaction: Transaction }>(['transaction', id], `/api/transactions/${id}`, !!id);

/** Simpan transaksi yang sudah tampil supaya layar berikutnya terbuka tanpa menunggu. */
export const rememberTransaction = (transaction: Transaction) => queryClient.setQueryData(['transaction', transaction.id], { transaction });

const PAGE_SIZE = 50;

/** Daftar catatan per halaman untuk satu saringan. Jumlah totalnya hanya ada di halaman pertama. */
export function useTransactionPages(query: string) {
  return useInfiniteQuery({
    queryKey: ['transactions', query],
    queryFn: ({ pageParam }) => api.get<TransactionPage>(`/api/transactions?limit=${PAGE_SIZE}&${query}${pageParam && `&cursor=${encodeURIComponent(pageParam)}`}`),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
  });
}

/** Setiap perubahan bisa memengaruhi saldo, anggaran, dan ruang pasangan sekaligus, jadi semuanya dimuat ulang. */
export const refreshAll = () => queryClient.invalidateQueries();

/** Server mencatat jadwal yang jatuh tempo saat data Beranda dibaca, jadi data itu dimuat lebih dulu. */
export async function refreshSchedules(nextRunDate: string) {
  if (nextRunDate <= today()) await queryClient.refetchQueries({ queryKey: ['dashboard', currentMonth()] });
  void refreshAll();
}

export function useSave<TInput = void, TResult = unknown>(mutationFn: (input: TInput) => Promise<TResult>, onSuccess?: (result: TResult, input: TInput) => void) {
  return useMutation({
    mutationFn,
    onSuccess: (result, input) => {
      void refreshAll();
      onSuccess?.(result, input);
    },
  });
}

/** Tarik ke bawah untuk memuat ulang. */
export function useRefresh() {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };
  return { refreshing, onRefresh: () => void onRefresh() };
}

export function errorText(error: unknown): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : 'Terjadi kendala. Coba lagi sebentar.';
}
