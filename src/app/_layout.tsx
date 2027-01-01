import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka';
import {
  PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Toast } from '@/features/toast';
import { TransactionDetail } from '@/features/transaction-detail';
import { setUnauthorizedListener } from '@/lib/api';
import { useSession } from '@/lib/auth';
import { forgetEverything, queryClient, restoreHome } from '@/lib/queries';
import { colors } from '@/theme';

export { ErrorScreen as ErrorBoundary } from '@/features/error-screen';

void SplashScreen.preventAutoHideAsync();

onlineManager.setEventListener((setOnline) => {
  const subscription = Network.addNetworkStateListener((state) => setOnline(state.isConnected !== false));
  return () => subscription.remove();
});

const FORMS = ['transaction', 'voice', 'receipt', 'settle', 'wallet-form', 'category-form', 'budget-form', 'recurring-form', 'friend-add', 'couple-form', 'profile', 'export'] as const;
const PAGES = ['summary', 'budgets', 'wallet', 'categories', 'recurring', 'friends', 'couple', 'recap'] as const;

/** Sesi yang dibuat bersamaan dengan akunnya berarti pengguna baru saja mendaftar. */
const isNewAccount = ({ session, user }: { session: { createdAt: Date | string }; user: { createdAt: Date | string } }) =>
  new Date(session.createdAt).getTime() - new Date(user.createdAt).getTime() < 10_000;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, Fredoka_600SemiBold,
  });
  const { data: session, isPending, refetch } = useSession();
  const userId = session?.user.id;
  // Sesi tersimpan langsung dipakai. Pengecekannya ke server berjalan di belakang.
  const [checked, setChecked] = useState(false);
  if (!checked && (session || !isPending)) setChecked(true);
  const ready = checked && (fontsLoaded || !!fontError);

  const [restoredFor, setRestoredFor] = useState<string>();
  if (userId && userId !== restoredFor) {
    restoreHome(userId);
    setRestoredFor(userId);
  }

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => subscription.remove();
  }, []);

  const wasSignedOut = useRef(false);
  useEffect(() => {
    if (!ready) return;
    if (!session) {
      forgetEverything();
      wasSignedOut.current = true;
    } else if (wasSignedOut.current) {
      wasSignedOut.current = false;
      if (isNewAccount(session)) router.push('/start');
    }
  }, [ready, session]);

  useEffect(() => {
    setUnauthorizedListener(() => void refetch());
    return () => setUnauthorizedListener(null);
  }, [refetch]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas }, animation: 'slide_from_right' }}>
          <Stack.Protected guard={!!session} redirectTo="welcome">
            <Stack.Screen name="(tabs)" />
            {PAGES.map((name) => <Stack.Screen key={name} name={name} />)}
            {FORMS.map((name) => <Stack.Screen key={name} name={name} options={{ animation: 'slide_from_bottom' }} />)}
            <Stack.Screen name="attachment" options={{ animation: 'fade' }} />
            <Stack.Screen name="start" options={{ animation: 'fade' }} />
          </Stack.Protected>
          <Stack.Protected guard={!session} redirectTo="(tabs)">
            <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
            <Stack.Screen name="forgot-password" />
          </Stack.Protected>
        </Stack>
        {session ? <><TransactionDetail /><Toast /></> : null}
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
