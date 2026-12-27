import { Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import {
  PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { setUnauthorizedListener } from '@/lib/api';
import { useSession } from '@/lib/auth';
import { queryClient } from '@/lib/queries';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync();

onlineManager.setEventListener((setOnline) => {
  const subscription = Network.addNetworkStateListener((state) => setOnline(state.isConnected !== false));
  return () => subscription.remove();
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, Fredoka_700Bold,
  });
  const { data: session, isPending, refetch } = useSession();
  const userId = session?.user.id;
  const [checked, setChecked] = useState(false);
  if (!checked && !isPending) setChecked(true);
  const ready = (fontsLoaded || !!fontError) && checked;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => subscription.remove();
  }, []);

  // Data satu akun tidak boleh terlihat oleh akun berikutnya.
  useEffect(() => {
    if (!userId) queryClient.clear();
  }, [userId]);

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
            <Stack.Screen name="transaction" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="voice" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="wallet" />
            <Stack.Screen name="transfer" />
            <Stack.Screen name="budget" />
            <Stack.Screen name="category" />
            <Stack.Screen name="settle" />
            <Stack.Screen name="export" />
            <Stack.Screen name="attachment" options={{ animation: 'fade' }} />
          </Stack.Protected>
          <Stack.Protected guard={!session} redirectTo="(tabs)">
            <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
            <Stack.Screen name="forgot-password" />
          </Stack.Protected>
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
