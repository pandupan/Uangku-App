import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, Search, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, Switch, TextInput, View, type TextInputProps } from 'react-native';

import { calendarWeeks, formatDateWithDay, groupDigits, monthLabel, shiftDay, shiftMonth, today, WEEKDAYS } from '@/lib/format';
import { colors, fonts, sticker, TOUCH } from '@/theme';
import { Chip, IconButton } from './button';
import { Sheet } from './sheet';
import { T } from './text';

export function Field({ label, hint, action, children }: { label: string; hint?: string | null; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.label}>
        <T weight="bold" size={13} style={{ flex: 1 }}>{label}</T>
        {action}
      </View>
      {children}
      {hint ? <T size={12} color={colors.muted}>{hint}</T> : null}
    </View>
  );
}

type InputProps = TextInputProps & { icon?: LucideIcon; trailing?: ReactNode };

export function Input({ icon: Icon, trailing, style, multiline, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.box, sticker.sm, focused && { backgroundColor: colors.white, borderColor: colors.yellow }]}>
      {Icon ? <Icon size={18} color={colors.inkMuted} /> : null}
      <TextInput
        maxFontSizeMultiplier={1.4}
        placeholderTextColor="#77727F"
        selectionColor={colors.orange}
        multiline={multiline}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[styles.input, multiline && { minHeight: 92, textAlignVertical: 'top', paddingTop: 12 }, style]}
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
        <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} hitSlop={12} onPress={() => setVisible((v) => !v)}>
          <Icon size={19} color={colors.inkMuted} />
        </Pressable>
      }
    />
  );
}

/** Kolom nominal Rupiah dengan titik ribuan otomatis. */
export function MoneyInput({ value, onChange, large, ...rest }: { value: string; onChange: (v: string) => void; large?: boolean } & Omit<TextInputProps, 'value' | 'onChange' | 'onChangeText'>) {
  return (
    <View style={[styles.box, sticker.sm, large && { minHeight: 64 }]}>
      <T weight="display" size={large ? 24 : 16} color={colors.inkMuted}>Rp</T>
      <TextInput
        maxFontSizeMultiplier={1.3}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor="#9A95A3"
        selectionColor={colors.orange}
        {...rest}
        value={groupDigits(value)}
        onChangeText={(text) => onChange(groupDigits(text))}
        style={[styles.input, { fontFamily: fonts.display, fontSize: large ? 28 : 17 }]}
      />
    </View>
  );
}

export type Option = { value: string; label: string; subtitle?: string; icon?: ReactNode; dot?: string };

type SelectProps = { title: string; value: string; options: Option[]; onChange: (value: string) => void; placeholder?: string; disabled?: boolean; testID?: string };

export function Select({ title, value, options, onChange, placeholder = 'Pilih salah satu', disabled, testID }: SelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);
  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter((o) => `${o.label} ${o.subtitle ?? ''}`.toLowerCase().includes(needle)) : options;
  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${selected?.label ?? placeholder}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.box, sticker.sm, disabled && { opacity: 0.55 }]}
      >
        <OptionMark option={selected} />
        <View style={{ flex: 1 }}>
          <T weight="bold" size={14.5} color={selected ? colors.ink : '#77727F'} numberOfLines={1}>{selected?.label ?? placeholder}</T>
          {selected?.subtitle ? <T size={11.5} color={colors.inkMuted} numberOfLines={1} money>{selected.subtitle}</T> : null}
        </View>
        <ChevronDown size={18} color={colors.ink} />
      </Pressable>

      <Sheet open={open} title={title} onClose={close}>
        {options.length > 8 ? (
          <View style={{ marginBottom: 10 }}>
            <Input icon={Search} value={query} onChangeText={setQuery} placeholder="Cari pilihan..." autoCorrect={false} />
          </View>
        ) : null}
        <FlatList
          data={shown}
          keyExtractor={(o) => o.value}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }}
          ListEmptyComponent={<T color={colors.muted} center style={{ padding: 20 }}>Tidak ada pilihan yang cocok.</T>}
          renderItem={({ item }) => {
            const active = item.value === value;
            const ink = active ? colors.ink : colors.cream;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  onChange(item.value);
                  close();
                }}
                android_ripple={{ color: '#3E3E4B' }}
                style={[styles.option, active && { backgroundColor: colors.yellow }]}
              >
                <OptionMark option={item} />
                <View style={{ flex: 1 }}>
                  <T weight="bold" size={15} color={ink}>{item.label}</T>
                  {item.subtitle ? <T size={12} color={active ? '#3B3520' : colors.muted} money>{item.subtitle}</T> : null}
                </View>
                {active ? <Check size={18} color={colors.ink} strokeWidth={3} /> : null}
              </Pressable>
            );
          }}
        />
      </Sheet>
    </>
  );
}

function OptionMark({ option }: { option?: Option }) {
  if (option?.icon) return option.icon;
  if (option?.dot) return <View style={[styles.dot, { backgroundColor: option.dot }]} />;
  return null;
}

type DateProps = { title?: string; value: string; onChange: (ymd: string) => void; min?: string; max?: string; testID?: string };

export function DateField({ title = 'Pilih Tanggal', value, onChange, min, max, testID }: DateProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(value.slice(0, 7));
  const now = today();
  const blocked = (ymd: string) => (!!min && ymd < min) || (!!max && ymd > max);
  const pick = (ymd: string) => {
    onChange(ymd);
    setOpen(false);
  };
  const shortcuts = [
    { label: 'Hari ini', ymd: now },
    { label: 'Kemarin', ymd: shiftDay(now, -1) },
    { label: '2 hari lalu', ymd: shiftDay(now, -2) },
  ];

  return (
    <>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${formatDateWithDay(value)}`}
        onPress={() => {
          setMonth(value.slice(0, 7));
          setOpen(true);
        }}
        style={[styles.box, sticker.sm]}
      >
        <CalendarDays size={18} color={colors.ink} />
        <T weight="bold" size={14.5} color={colors.ink} style={{ flex: 1 }}>{formatDateWithDay(value)}</T>
        <ChevronDown size={18} color={colors.ink} />
      </Pressable>

      <Sheet open={open} title={title} onClose={() => setOpen(false)}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {shortcuts.filter((s) => !blocked(s.ymd)).map((s) => (
            <Chip key={s.label} label={s.label} selected={s.ymd === value} onPress={() => pick(s.ymd)} />
          ))}
        </View>
        <View style={styles.monthRow}>
          <IconButton icon={ChevronLeft} label="Bulan sebelumnya" onPress={() => setMonth(shiftMonth(month, -1))} />
          <T weight="display" size={17}>{monthLabel(month)}</T>
          <IconButton icon={ChevronRight} label="Bulan berikutnya" onPress={() => setMonth(shiftMonth(month, 1))} />
        </View>
        <View style={styles.week}>
          {WEEKDAYS.map((d) => <T key={d} size={12} weight="bold" color={colors.muted} center style={{ flex: 1 }}>{d}</T>)}
        </View>
        {calendarWeeks(month).map((week) => (
          <View key={week[0].ymd} style={styles.week}>
            {week.map((d) => {
              const active = d.ymd === value;
              const disabled = blocked(d.ymd);
              return (
                <Pressable
                  key={d.ymd}
                  accessibilityRole="button"
                  accessibilityLabel={formatDateWithDay(d.ymd)}
                  accessibilityState={{ selected: active, disabled }}
                  disabled={disabled}
                  onPress={() => pick(d.ymd)}
                  style={[styles.day, active && [sticker.sm, { backgroundColor: colors.yellow }], !active && d.ymd === now && { borderColor: colors.yellow }]}
                >
                  <T weight="bold" size={14} money color={active ? colors.ink : disabled ? '#5B5868' : d.inMonth ? colors.cream : '#757186'}>{d.day}</T>
                </Pressable>
              );
            })}
          </View>
        ))}
      </Sheet>
    </>
  );
}

export function MonthSwitcher({ month, onChange, allowAll }: { month: string; onChange: (month: string) => void; allowAll?: boolean }) {
  const all = month === 'ALL';
  return (
    <View style={styles.months}>
      {all ? null : <IconButton icon={ChevronLeft} label="Bulan sebelumnya" color={colors.card} onPress={() => onChange(shiftMonth(month, -1))} />}
      <T weight="bold" size={14} center style={{ flex: 1 }}>{all ? 'Semua Bulan' : monthLabel(month)}</T>
      {all ? null : <IconButton icon={ChevronRight} label="Bulan berikutnya" color={colors.card} onPress={() => onChange(shiftMonth(month, 1))} />}
      {allowAll ? <Chip label={all ? 'Per Bulan' : 'Semua'} selected={all} onPress={() => onChange(all ? today().slice(0, 7) : 'ALL')} /> : null}
    </View>
  );
}

export function Toggle({ label, text, value, onChange, disabled }: { label: string; text?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={styles.toggle}
    >
      <View style={{ flex: 1 }}>
        <T weight="bold" size={14}>{label}</T>
        {text ? <T size={12} color={colors.muted}>{text}</T> : null}
      </View>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
        <Switch value={value} disabled={disabled} trackColor={{ false: '#4A4A52', true: colors.yellow }} thumbColor={value ? colors.canvas : colors.cream} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: { minHeight: TOUCH + 2, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, backgroundColor: colors.cream, paddingHorizontal: 14, paddingVertical: 4 },
  input: { flex: 1, minHeight: 40, paddingVertical: 0, color: colors.ink, fontFamily: fonts.semibold, fontSize: 15.5 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: colors.ink },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, marginBottom: 4 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 14 },
  week: { flexDirection: 'row', gap: 4, marginBottom: 4 },
  day: { flex: 1, height: 42, borderRadius: 13, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  months: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: TOUCH },
});
