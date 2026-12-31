import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { FormScreen, goBack } from '@/components/screen';
import { InviteCodeForm } from '@/features/invite';
import { api } from '@/lib/api';
import { errorText, useApp, useSave } from '@/lib/queries';
import { setCoupleMode } from '@/lib/store';

/** Membuat Ruang Pasangan baru, atau bergabung bila `join` ada (boleh kosong). */
export default function CoupleFormScreen() {
  const { join } = useLocalSearchParams<{ join?: string }>();
  const { userId } = useApp();
  const [name, setName] = useState('Rumah Kita');
  const enter = useSave(
    ({ path, body }: { path: string; body: object }) => api.post(path, body),
    () => {
      setCoupleMode(userId, true);
      goBack();
    },
  );
  if (join !== undefined) {
    return (
      <FormScreen title={join ? 'Kamu diundang berdua' : 'Gabung dengan kode'} testID="couple-join" locked={enter.isPending}>
        <InviteCodeForm
          kind="join"
          label="Kode atau tautan dari pasanganmu"
          submitLabel="Gabung"
          initialCode={join}
          busy={enter.isPending}
          error={errorText(enter.error)}
          onSubmit={(inviteCode) => enter.mutate({ path: '/api/couple/join', body: { inviteCode } })}
        />
      </FormScreen>
    );
  }
  const create = () => name.trim() && enter.mutate({ path: '/api/couple', body: { name: name.trim() } });
  return (
    <FormScreen
      title="Undang pasangan"
      testID="couple-create"
      locked={enter.isPending}
      footer={
        <>
          <Notice text={errorText(enter.error)} />
          <Button tone="primary" testID="couple-create-submit-btn" label="Buat dan dapatkan kode" loading={enter.isPending} disabled={!name.trim()} onPress={create} />
        </>
      }
    >
      <Field label="Nama ruang kalian" hint="Namanya belum bisa diganti setelah ruang dibuat.">
        <Input testID="couple-create-name-input" maxLength={80} value={name} onChangeText={setName} onSubmitEditing={create} />
      </Field>
    </FormScreen>
  );
}
