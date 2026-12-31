import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Delete, Eye, EyeOff, Search, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode, type Ref } from 'react';
import { FlatList, Pressable, StyleSheet, Switch, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { calendarWeeks, currentMonth, dayLabel, formatDate, monthLabel, MONTHS, parseAmount, rupiah, shiftDay, shiftMonth, today, WEEKDAYS } from '@/lib/format';
import { colors, fonts, TOUCH } from '@/theme';
import { Chip, ChipGroup, IconButton } from './button';
import { WalletIcon } from './icons';
import { Sheet } from './sheet';
import { T, useMoney } from './text';

export function Field({ label, hint, children }: { label: string; hint?: string | null; children: ReactNode }) {
  return (
    <View style={{ gap: 7 }}>
      <T weight="bold" size={14}>{label}</T>
      {children}
      {hint ? <T size={14} color={colors.muted}>{hint}</T> : null}
    </View>
  );
}

type InputProps = TextInputProps & { ref?: Ref<TextInputInstance>; icon?: LucideIcon; trailing?: ReactNode };

export function Input({ icon: Icon, trailing, style, multiline, onFocus, onBlur, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, focused && { borderColor: colors.yellow }]}>
      {Icon ? <Icon size={19} color={colors.muted} /> : null}
      <TextInput
        maxFontSizeMultiplier={1.4}
        placeholderTextColor={colors.muted}
        selectionColor={colors.yellow}
        multiline={multiline}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, multiline && styles.multiline, style]}
      />
      {trailing}
    </View>
  );
}

export function PasswordInput(props: InputProps) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <Input
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={!visible}
      trailing={
        <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} hitSlop={12} onPress={() => setVisible(!visible)}>
          <Icon size={20} color={colors.muted} />
        </Pressable>
      }
    />
  );
}

/** Batas server Rp 1 triliun, jadi angka ke-13 tidak diterima. */
export const MAX_AMOUNT = 999_999_999_999;

type AmountProps = { value: number; onChange: (value: number) => void; testID?: string; onSubmit?: () => void };

/** Kolom nominal Rupiah. Titik ribuan muncul saat mengetik. */
export function AmountInput({ value, onChange, testID, onSubmit }: AmountProps) {
  return (
    <Input
      testID={testID}
      keyboardType="number-pad"
      placeholder="Rp 0"
      value={value ? rupiah(value) : ''}
      onChangeText={(text) => onChange(Math.min(MAX_AMOUNT, parseAmount(text)))}
      onSubmitEditing={onSubmit}
      style={{ fontFamily: fonts.bold, fontVariant: ['tabular-nums'] }}
    />
  );
}

const PAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'delete'];

/** Papan angka sendiri, supaya kategori dan tombol simpan tidak tertutup papan ketik. */
export function AmountPad({ value, onChange }: AmountProps) {
  const press = (key: string) => {
    const next = key === 'delete' ? Math.floor(value / 10) : Number(`${value}${key}`);
    if (next <= MAX_AMOUNT) onChange(next);
  };
  return (
    <View style={styles.pad} testID="amount-pad">
      {PAD_KEYS.map((key) => (
        <Pressable
          key={key}
          testID={`amount-pad-${key}`}
          accessibilityRole="button"
          accessibilityLabel={key === 'delete' ? 'Hapus angka terakhir' : key}
          onPress={() => press(key)}
          onLongPress={key === 'delete' ? () => onChange(0) : undefined}
          style={({ pressed }) => [styles.padKey, key === 'delete' && { backgroundColor: 'transparent' }, pressed && { backgroundColor: colors.line }]}
        >
          {key === 'delete' ? <Delete size={24} color={colors.cream} /> : <T weight="display" size={21} maxFontSizeMultiplier={1.2}>{key}</T>}
        </Pressable>
      ))}
    </View>
  );
}

export type Option = { value: string; label: string; text?: string; icon?: ReactNode };

type SelectProps = { title: string; value: string; options: Option[]; onChange: (value: string) => void; placeholder?: string; testID?: string };

export function Select({ title, value, options, onChange, placeholder = 'Pilih salah satu', testID }: SelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);
  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter((o) => o.label.toLowerCase().includes(needle)) : options;
  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`${title}: ${selected?.label ?? placeholder}`} onPress={() => setOpen(true)} style={styles.box}>
        {selected?.icon}
        <View style={{ flex: 1 }}>
          <T weight="bold" color={selected ? colors.cream : colors.muted} numberOfLines={1}>{selected?.label ?? placeholder}</T>
          {selected?.text ? <T size={13} color={colors.muted} numberOfLines={1} money>{selected.text}</T> : null}
        </View>
        <ChevronDown size={19} color={colors.muted} />
      </Pressable>
      {open ? (
        <Sheet title={title} onClose={close} scroll={false}>
          {options.length > 12 ? (
            <View style={{ marginBottom: 10 }}>
              <Input icon={Search} value={query} onChangeText={setQuery} placeholder="Cari" autoCorrect={false} />
            </View>
          ) : null}
          <FlatList
            data={shown}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            style={{ flexGrow: 0 }}
            ListEmptyComponent={<T color={colors.muted} center style={{ padding: 20 }}>Tidak ada yang cocok.</T>}
            renderItem={({ item }) => (
              <Pressable
                testID={testID ? `${testID}-option-${item.value}` : undefined}
                accessibilityRole="button"
                accessibilityState={{ selected: item.value === value }}
                onPress={() => {
                  onChange(item.value);
                  close();
                }}
                style={({ pressed }) => [styles.option, (pressed || item.value === value) && { backgroundColor: colors.raised }]}
              >
                {item.icon}
                <View style={{ flex: 1 }}>
                  <T weight="bold">{item.label}</T>
                  {item.text ? <T size={13} color={colors.muted} money>{item.text}</T> : null}
                </View>
                {item.value === value ? <Check size={19} color={colors.yellow} strokeWidth={3} /> : null}
              </Pressable>
            )}
          />
        </Sheet>
      ) : null}
    </>
  );
}

type ChoiceProps = { label: string; value: string; options: Option[]; onChange: (value: string) => void; maxChips?: number; testID: string };

/** Pilihan tunggal berlabel: chip bila sedikit, daftar bila banyak. */
export function Choice({ label, value, options, onChange, maxChips = 8, testID }: ChoiceProps) {
  return (
    <Field label={label}>
      {options.length > maxChips ? (
        <Select title={label} value={value} options={options} onChange={onChange} testID={testID} />
      ) : (
        <ChipGroup value={value} onChange={onChange} options={options.map((o) => ({ ...o, testID: `${testID}-option-${o.value}` }))} />
      )}
    </Field>
  );
}

type WalletFieldProps = {
  label: string;
  value: string;
  onChange: (id: string) => void;
  /** Saldo hanya ada untuk dompet yang boleh dilihat pengguna. */
  wallets: { id: string; name: string; icon: string; type: string; balance?: number }[];
  /** Nominal yang akan keluar, untuk memberi tahu bila saldonya kurang. */
  spending?: number;
  testID: string;
};

export function WalletField({ label, value, onChange, wallets, spending = 0, testID }: WalletFieldProps) {
  const money = useMoney();
  const balance = wallets.find((w) => w.id === value)?.balance;
  return (
    <View style={{ gap: 7 }}>
      <Choice
        label={label}
        value={value}
        onChange={onChange}
        testID={testID}
        options={wallets.map((w) => ({ value: w.id, label: w.name, icon: <WalletIcon icon={w.icon} type={w.type} size="xs" />, text: w.balance === undefined ? undefined : money(w.balance) }))}
      />
      {balance === undefined ? null : (
        <T size={14} color={colors.muted} money testID={`${testID}-balance`}>
          Saldo {money(balance)}
          {spending > balance ? <T size={14} color={colors.yellow}> tidak cukup, nanti jadi minus</T> : null}
        </T>
      )}
    </View>
  );
}

type DateProps = { title: string; value: string; onChange: (ymd: string) => void; min?: string; max?: string; testID?: string };

export function DateField({ title, value, onChange, min, max, testID }: DateProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`${title}: ${dayLabel(value)}`} onPress={() => setOpen(true)} style={styles.box}>
        <CalendarDays size={19} color={colors.muted} />
        <T weight="bold" style={{ flex: 1 }}>{formatDate(value)}</T>
        <ChevronDown size={19} color={colors.muted} />
      </Pressable>
      {open ? <CalendarSheet title={title} value={value} min={min} max={max} onClose={() => setOpen(false)} onChange={onChange} /> : null}
    </>
  );
}

function CalendarSheet({ title, value, onChange, min, max, onClose }: DateProps & { onClose: () => void }) {
  const [month, setMonth] = useState(value.slice(0, 7));
  const now = today();
  return (
    <Sheet title={title} onClose={onClose}>
      <Stepper label={monthLabel(month)} unit="Bulan" onStep={(step) => setMonth(shiftMonth(month, step))} />
      <View style={styles.week}>
        {WEEKDAYS.map((d) => <T key={d} size={13} weight="bold" color={colors.muted} center style={{ flex: 1 }}>{d}</T>)}
      </View>
      {calendarWeeks(month).map((week) => (
        <View key={week[0].ymd} style={styles.week}>
          {week.map((d) => {
            const active = d.ymd === value;
            const disabled = (!!min && d.ymd < min) || (!!max && d.ymd > max);
            return (
              <Pressable
                key={d.ymd}
                testID={`day-${d.ymd}`}
                accessibilityRole="button"
                accessibilityLabel={formatDate(d.ymd)}
                accessibilityState={{ selected: active, disabled }}
                disabled={disabled}
                onPress={() => {
                  onChange(d.ymd);
                  onClose();
                }}
                style={({ pressed }) => [styles.day, (active || pressed) && { backgroundColor: active ? colors.yellow : colors.raised }, d.ymd === now && { borderColor: colors.yellow }]}
              >
                <T weight="bold" money color={active ? colors.ink : disabled ? '#5B5868' : d.inMonth ? colors.cream : colors.muted}>{d.day}</T>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Sheet>
  );
}

function Stepper({ label, unit, onStep }: { label: string; unit: string; onStep: (step: 1 | -1) => void }) {
  return (
    <View style={styles.stepper}>
      <IconButton icon={ChevronLeft} label={`${unit} sebelumnya`} onPress={() => onStep(-1)} testID="step-prev" />
      <T weight="display" size={19}>{label}</T>
      <IconButton icon={ChevronRight} label={`${unit} berikutnya`} onPress={() => onStep(1)} testID="step-next" />
    </View>
  );
}

/** Pemilih bulan. Nilai "ALL" berarti semua bulan (hanya bila `allowAll`). */
export function MonthPicker({ month, onChange, allowAll }: { month: string; onChange: (month: string) => void; allowAll?: boolean }) {
  const [open, setOpen] = useState(false);
  const all = month === 'ALL';
  const [name, year] = monthLabel(month).split(' ');
  const label = all ? 'Semua bulan' : year === currentMonth().slice(0, 4) ? name : `${name} ${year}`;
  return (
    <>
      <Chip testID="month-picker" label={label} trailing={<ChevronDown size={17} color={colors.cream} />} onPress={() => setOpen(true)} />
      {open ? (
        <MonthSheet
          month={month}
          allowAll={allowAll}
          onClose={() => setOpen(false)}
          onPick={(next) => {
            setOpen(false);
            onChange(next);
          }}
        />
      ) : null}
    </>
  );
}

function MonthSheet({ month, allowAll, onPick, onClose }: { month: string; allowAll?: boolean; onPick: (month: string) => void; onClose: () => void }) {
  const [year, setYear] = useState(Number((month === 'ALL' ? currentMonth() : month).slice(0, 4)));
  return (
    <Sheet title="Lihat bulan" onClose={onClose}>
      <Stepper label={String(year)} unit="Tahun" onStep={(step) => setYear(year + step)} />
      <View style={styles.months}>
        {MONTHS.map((name, index) => {
          const key = `${year}-${String(index + 1).padStart(2, '0')}`;
          return <View key={key} style={{ width: '31.5%', flexDirection: 'row' }}><Chip fill testID={`month-option-${key}`} label={name} selected={key === month} onPress={() => onPick(key)} /></View>;
        })}
      </View>
      {allowAll ? <Chip testID="month-option-ALL" label="Semua bulan" selected={month === 'ALL'} onPress={() => onPick('ALL')} /> : null}
    </Sheet>
  );
}

type ToggleProps = { label: string; text?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean; testID?: string };

export function Toggle({ label, text, value, onChange, disabled, testID }: ToggleProps) {
  return (
    <Pressable testID={testID} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} disabled={disabled} onPress={() => onChange(!value)} style={styles.toggle}>
      <View style={{ flex: 1 }}>
        <T weight="bold">{label}</T>
        {text ? <T size={14} color={colors.muted}>{text}</T> : null}
      </View>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
        <Switch value={value} disabled={disabled} trackColor={{ false: '#56525F', true: '#3AA864' }} thumbColor={colors.white} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: TOUCH + 2, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.canvas, paddingHorizontal: 14, paddingVertical: 4 },
  input: { flex: 1, minWidth: 0, minHeight: 40, paddingVertical: 0, color: colors.cream, fontFamily: fonts.medium, fontSize: 16 },
  multiline: { minHeight: 92, textAlignVertical: 'top', paddingTop: 10 },
  pad: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  padKey: { flexBasis: '32%', flexGrow: 1, minHeight: 44, borderRadius: 12, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row', gap: 4, marginBottom: -8 },
  day: { flex: 1, height: 44, borderRadius: 13, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  months: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 6 },
});
