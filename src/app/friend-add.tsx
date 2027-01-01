import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { FormScreen } from '@/components/screen';
import { InviteCodeForm } from '@/features/invite';
import { PersonLine } from '@/features/person-line';
import { api } from '@/lib/api';
import { readInvite } from '@/lib/invite';
import { errorText, useSave } from '@/lib/queries';
import type { FriendLookup, FriendRelation } from '@/lib/types';

const REQUEST_LABEL: Partial<Record<FriendRelation, string>> = { NONE: 'Kirim permintaan', PENDING_IN: 'Terima permintaan' };
const RELATION_NOTE: Partial<Record<FriendRelation, string>> = {
  ACCEPTED: 'Kalian sudah berteman.',
  PENDING_OUT: 'Permintaan terkirim. Tunggu dia menerimanya.',
  SELF: 'Ini kodemu sendiri. Minta kode temanmu, ya.',
};

/** Cari teman lewat kode, tautan, atau QR, lalu kirim permintaan. */
export default function FriendAddScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [invited] = useState(() => readInvite(params.code ?? '', 'add'));
  const [code, setCode] = useState(invited);
  const lookup = useQuery({ queryKey: ['lookup', code], queryFn: () => api.get<FriendLookup>(`/api/friends?lookup=${encodeURIComponent(code)}`), enabled: code !== '', retry: false });
  const request = useSave(() => api.post('/api/friends/request', { friendCode: code }));
  const found = lookup.isError ? undefined : lookup.data;
  const requestLabel = found && REQUEST_LABEL[found.relation];
  return (
    <FormScreen title="Tambah teman" testID="friend-add" locked={request.isPending}>
      <InviteCodeForm
        kind="add"
        label="Kode atau tautan dari temanmu"
        submitLabel="Cari"
        initialCode={invited}
        primary={!requestLabel}
        busy={lookup.isFetching}
        error={errorText(lookup.error)}
        onSubmit={(next) => (next === code ? void lookup.refetch() : setCode(next))}
      />
      {found ? (
        <View style={{ gap: 12 }} testID="friends-lookup-preview">
          <PersonLine name={found.candidate.name} image={found.candidate.image} note={RELATION_NOTE[found.relation] ?? found.candidate.friendCode} />
          {requestLabel ? <Button tone="primary" testID="friends-send-request-btn" label={requestLabel} loading={request.isPending} onPress={() => request.mutate()} /> : null}
        </View>
      ) : null}
      <Notice text={errorText(request.error)} />
    </FormScreen>
  );
}
