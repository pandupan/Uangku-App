import { useState } from 'react';
import { View } from 'react-native';

import { CoupleArt } from '@/components/brand';
import { Button } from '@/components/button';
import { Card, SectionTitle } from '@/components/card';
import { Notice } from '@/components/feedback';
import { Field, Input } from '@/components/fields';
import { T } from '@/components/text';
import { api } from '@/lib/api';
import { errorText, useSave } from '@/lib/queries';
import { colors } from '@/theme';

export function CoupleStart() {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [hint, setHint] = useState<{ create?: string; join?: string }>({});
  const create = useSave((value: string) => api.post('/api/couple', { name: value }));
  const join = useSave((inviteCode: string) => api.post('/api/couple/join', { inviteCode }));

  const submitCreate = () => {
    if (!name.trim()) return setHint({ create: 'Nama Ruang Pasangan wajib diisi.' });
    setHint({});
    create.mutate(name.trim());
  };
  const submitJoin = () => {
    if (code.trim().length < 6) return setHint({ join: 'Masukkan kode undangan 6 sampai 8 karakter dari pasanganmu.' });
    setHint({});
    join.mutate(code.trim());
  };

  return (
    <>
      <Card color={colors.plum} pattern="dots" style={{ gap: 12 }}>
        <View style={{ alignItems: 'center' }}><CoupleArt width={170} /></View>
        <T weight="display" size={22} center>Kelola uang berdua</T>
        <T color={colors.soft} center>Dompet pribadimu tetap privat kecuali kamu pilih untuk dibagikan. Patungan, dompet bersama, dan pelunasan ada di satu tempat.</T>
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Buat Ruang Pasangan" text="Kamu dapat kode undangan dan satu Dompet Bersama" />
        <Field label="Nama Ruang Pasangan">
          <Input testID="couple-name" value={name} onChangeText={setName} placeholder="Mis. Rumah Kita" maxLength={80} />
        </Field>
        <Notice tone="error" text={hint.create ?? errorText(create.error)} />
        <Button testID="couple-create" label="Buat Ruang Pasangan" loading={create.isPending} onPress={submitCreate} />
      </Card>
      <Card style={{ gap: 14 }}>
        <SectionTitle title="Punya kode undangan?" text="Masukkan kode dari pasanganmu untuk terhubung" />
        <Field label="Kode Undangan">
          <Input testID="couple-code" value={code} onChangeText={(v) => setCode(v.toUpperCase().replace(/\s/g, ''))} placeholder="Contoh: ABCD2345" autoCapitalize="characters" autoCorrect={false} maxLength={8} />
        </Field>
        <Notice tone="error" text={hint.join ?? errorText(join.error)} />
        <Button testID="couple-join" label="Gabung Ruang Pasangan" color={colors.mint} loading={join.isPending} onPress={submitJoin} />
      </Card>
    </>
  );
}
