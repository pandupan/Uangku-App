import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/features/tab-bar';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.canvas } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="transactions" />
      <Tabs.Screen name="wallets" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
