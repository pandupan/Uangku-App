import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Loading, Notice } from '@/components/feedback';
import { MonthPicker } from '@/components/fields';
import { Screen } from '@/components/screen';
import { currentMonth } from '@/lib/format';
import { errorText, useDashboard } from '@/lib/queries';
import type { Dashboard } from '@/lib/types';

type Props = { title: string; children: (data: Dashboard) => ReactNode; /** Bulan awal. Kosong berarti bulan ini. */ month?: string; back?: boolean; actions?: ReactNode; testID: string };

/** Layar yang isinya mengikuti satu bulan: Beranda, Ringkasan, dan Anggaran. */
export function MonthScreen({ children, month: initial, actions, ...screen }: Props) {
  const [picked, setPicked] = useState(initial);
  const month = picked ?? currentMonth();
  const { data, error, refetch } = useDashboard(month);
  return (
    <Screen {...screen} actions={<><MonthPicker month={month} onChange={setPicked} />{actions}</>}>
      <Notice text={errorText(error)} onRetry={() => void refetch()} />
      {data ? (
        // Saat pindah bulan, angka lama tetap terlihat tapi redup sampai yang baru datang.
        <View style={{ gap: 16, opacity: data.month === month ? 1 : 0.5 }}>{children(data)}</View>
      ) : error ? null : (
        <>
          <Loading height={220} />
          <Loading height={320} />
        </>
      )}
    </Screen>
  );
}
