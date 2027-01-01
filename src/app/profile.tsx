import { Camera, ImagePlus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, ButtonRow } from '@/components/button';
import { Loading, Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { Avatar } from '@/components/icons';
import { useUpload } from '@/components/photo-field';
import { FormScreen, goBack } from '@/components/screen';
import { api } from '@/lib/api';
import { errorText, useApp, useSave } from '@/lib/queries';
import type { User } from '@/lib/types';

const updateProfile = (change: Partial<User>) => api.patch('/api/profile', change);

export default function ProfileRoute() {
  const { user } = useApp();
  return user ? <ProfileForm user={user} /> : <FormScreen title="Ubah profil"><Loading /></FormScreen>;
}

/** Ubah nama dan foto. Foto langsung berlaku, nama setelah Simpan. */
function ProfileForm({ user }: { user: User }) {
  const [name, setName] = useState(user.name);
  const photo = useSave((image: string | null) => updateProfile({ image }));
  const upload = useUpload('avatar', photo.mutate);
  const save = useSave(async () => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Nama tidak boleh kosong.');
    if (trimmed !== user.name) await updateProfile({ name: trimmed });
  }, goBack);
  const busy = upload.isPending || photo.isPending;
  return (
    <FormScreen
      testID="profile-form"
      title="Ubah profil"
      dirty={name.trim() !== user.name}
      locked={busy || save.isPending}
      footer={<><Notice text={errorText(upload.error ?? photo.error ?? save.error)} testID="settings-error" /><Button tone="primary" testID="settings-save-btn" label="Simpan" loading={save.isPending} disabled={busy} onPress={() => save.mutate()} /></>}
    >
      <View style={{ alignItems: 'center' }}><Avatar name={name} image={user.image} size={96} /></View>
      {busy ? <Button loading label="Menyimpan foto" onPress={() => {}} /> : (
        <ButtonRow>
          <Button fill testID="settings-avatar-camera" label="Kamera" icon={Camera} onPress={() => upload.mutate('camera')} />
          <Button fill testID="settings-avatar-gallery" label="Galeri" icon={ImagePlus} onPress={() => upload.mutate('gallery')} />
        </ButtonRow>
      )}
      {user.image && !busy ? <Button tone="danger" testID="settings-avatar-remove" label="Hapus foto" icon={Trash2} onPress={() => photo.mutate(null)} /> : null}
      <Field label="Nama">
        <Input testID="settings-name-input" autoComplete="name" maxLength={100} value={name} onChangeText={setName} onSubmitEditing={() => save.mutate()} />
      </Field>
    </FormScreen>
  );
}
