import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type TextInputInstance, type TextInputProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button } from '@/components/button';
import { Notice } from '@/components/feedback';
import { Field, Input, PasswordInput } from '@/components/fields';
import { FormScreen } from '@/components/screen';
import { T } from '@/components/text';
import { AuthProblem, signInWithGoogle } from '@/lib/auth';
import { errorText } from '@/lib/queries';
import { colors } from '@/theme';

/** Kerangka layar akun: judul besar di atas, isinya di bawah. */
export function AuthScreen({ title, lead, children, onClose }: { title: string; lead?: string; children: ReactNode; onClose?: () => void }) {
  return (
    <FormScreen title="UangKU" color={colors.canvas} onClose={onClose}>
      <View style={{ gap: 6 }}>
        <T weight="display" size={29} accessibilityRole="header">{title}</T>
        {lead ? <T color={colors.soft}>{lead}</T> : null}
      </View>
      {children}
    </FormScreen>
  );
}

export type AuthField = {
  name: string;
  label: string;
  placeholder: string;
  autoComplete: TextInputProps['autoComplete'];
  type: 'email' | 'password' | 'text';
  /** Pesan bila isinya belum benar, atau `null`. */
  problem: (value: string) => string | null;
};

export const EMAIL_FIELD: AuthField = {
  name: 'email',
  label: 'Email',
  placeholder: 'nama@email.com',
  autoComplete: 'email',
  type: 'email',
  problem: (value) => (/^\S+@\S+\.\S+$/u.test(value) ? null : 'Isi alamat emailmu, misalnya nama@email.com.'),
};

type FormProps<K extends string> = {
  /** Awalan `testID`. */
  id: string;
  fields: readonly (AuthField & { name: K })[];
  submitLabel: string;
  onSubmit: (values: Record<K, string>) => Promise<unknown>;
  /** Isi di antara kolom terakhir dan tombol. */
  children?: ReactNode;
};

/** Formulir akun. Pesan salah muncul di bawah kolomnya. */
export function AuthForm<K extends string>({ id, fields, submitLabel, onSubmit, children }: FormProps<K>) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(({ name }) => [name, ''])) as Record<K, string>);
  const inputs = useRef<Partial<Record<string, TextInputInstance | null>>>({});
  const submit = useMutation({
    mutationFn: async () => {
      const clean = { ...values };
      for (const { name, type, problem } of fields) {
        if (type !== 'password') clean[name] = values[name].trim();
        const message = problem(clean[name]);
        if (message) throw new AuthProblem(message, name);
      }
      await onSubmit(clean);
    },
    onError: (error) => error instanceof AuthProblem && error.field && inputs.current[error.field]?.focus(),
  });
  const { error } = submit;
  const wrongField = error instanceof AuthProblem ? error.field : undefined;
  return (
    <>
      {fields.map(({ name, label, placeholder, autoComplete, type }, index) => {
        const Control = type === 'password' ? PasswordInput : Input;
        const next = fields[index + 1];
        return (
          <Field key={name} label={label}>
            <Control
              ref={(input: TextInputInstance | null) => {
                inputs.current[name] = input;
              }}
              testID={`${id}-${name}`}
              placeholder={placeholder}
              autoComplete={autoComplete}
              keyboardType={type === 'email' ? 'email-address' : 'default'}
              autoCapitalize={type === 'text' ? 'words' : 'none'}
              autoCorrect={false}
              value={values[name]}
              onChangeText={(text) => setValues((current) => ({ ...current, [name]: text }))}
              returnKeyType={next ? 'next' : 'go'}
              submitBehavior={next ? 'submit' : 'blurAndSubmit'}
              onSubmitEditing={() => (next ? inputs.current[next.name]?.focus() : submit.mutate())}
            />
            {wrongField === name ? <T weight="semibold" color={colors.coral} accessibilityRole="alert" testID={`${id}-error`}>{error?.message}</T> : null}
          </Field>
        );
      })}
      {children}
      {wrongField ? null : <Notice text={errorText(error)} testID={`${id}-error`} />}
      <Button tone="primary" testID={`${id}-submit`} label={submitLabel} loading={submit.isPending} onPress={() => submit.mutate()} />
    </>
  );
}

/** Tombol Google beserta pemisah ke formulir email. */
export function GoogleButton({ id, label }: { id: 'login' | 'register'; label: string }) {
  const google = useMutation({ mutationFn: () => signInWithGoogle(`/${id}`) });
  return (
    <>
      <Button tone="white" testID={`${id}-google-btn`} label={google.isPending ? 'Membuka Google' : label} art={<GoogleLogo />} loading={google.isPending} onPress={() => google.mutate()} />
      <Notice text={errorText(google.error)} testID={`${id}-google-error`} />
      <View style={styles.divider}>
        <View style={styles.line} />
        <T size={14} color={colors.muted}>atau pakai email</T>
        <View style={styles.line} />
      </View>
    </>
  );
}

function GoogleLogo() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: colors.line },
});
