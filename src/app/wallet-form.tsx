import { useLocalSearchParams } from 'expo-router';

import { WalletFormScreen } from '@/features/wallet-form';
import { useApp } from '@/lib/queries';

export default function WalletFormRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { wallets } = useApp();
  const wallet = wallets.find((item) => item.id === id);
  return <WalletFormScreen key={wallet?.id} wallet={wallet} />;
}
