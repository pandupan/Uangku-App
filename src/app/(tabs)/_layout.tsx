import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';

import { RecordButton, TabBar } from '@/features/tab-bar';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.canvas } }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="transactions" />
        <Tabs.Screen name="couple" />
        <Tabs.Screen name="wallets" />
        <Tabs.Screen name="settings" />
      </Tabs>
      <RecordButton />
    </View>
  );
}
