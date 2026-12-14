import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Modal, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { clock, pad, monthGrid } from '../utils/bookingSlot';

function Choice({ title, label, active, disabled, onPress, width }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={label || String(title)}
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      disabled={disabled} onPress={onPress} style={[s.cell, { width }, active && s.active]}>
      <Text style={[s.bold, active && s.white, disabled && s.muted]}>{title}</Text>
    </TouchableOpacity>
  );
}

export default function BookingPicker({ label, value, onChange, min, disabled, time = false }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hour, setHour] = useState(null);
  const show = () => { setOffset(0); setHour(null); setOpen(true); };
  const choose = v => { onChange(v); setOpen(false); };
  const field = (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={label + ' ' + value}
      disabled={disabled} onPress={show} style={time ? s.clockButton : s.row}>
      {!time && <Text style={s.value}>{value || '—'}</Text>}
      <Ionicons name={time ? 'time-outline' : 'calendar-outline'} size={24} color="#236537" />
    </TouchableOpacity>
  );

  function calendar() {
    const base = value && value >= min && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : min;
    const { first, key, cells } = monthGrid(base, offset);
    const locale = i18n.language || 'en';
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
    return <>
      <View style={s.row}>
        <Choice width="15%" title="‹" label={t('slotPrev')} disabled={key <= min.slice(0,7)}
          onPress={() => setOffset(offset - 1)} />
        <Text style={s.bold}>{first.toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })}</Text>
        <Choice width="15%" title="›" label={t('slotNext')} onPress={() => setOffset(offset + 1)} />
      </View>
      <View style={s.grid}>
        {Array.from({ length: 7 }, (_, i) =>
          <Text key={i} numberOfLines={1} style={s.day}>{weekday.format(new Date(Date.UTC(2023,0,1+i)))}</Text>)}
        {cells.map((date, i) => date ?
          <Choice key={date} width="14.28%" title={Number(date.slice(-2))} label={date}
            disabled={date < min} active={date === value} onPress={() => choose(date)} /> :
          <View key={i} style={s.day} />)}
      </View>
    </>;
  }

  function times() {
    const pickingHour = hour === null;
    return <>
      <Text style={s.prompt}>{pickingHour ? t('slotHour') : hour + ' : ' + t('slotMinute')}</Text>
      <View style={s.grid}>
        {Array.from({ length: pickingHour ? 24 : 60 }, (_, i) => {
          const n = pad(i);
          return <Choice key={n} width="16.66%" title={n}
            active={clock(value)?.split(':')[pickingHour ? 0 : 1] === n}
            onPress={() => pickingHour ? setHour(n) : choose(hour + ':' + n)} />;
        })}
      </View>
    </>;
  }

  return <>
    <Text style={s.label}>{label}</Text>
    <View style={s.box}>
      {time && <TextInput accessibilityLabel={label} style={s.timeInput} editable={!disabled}
        value={value} onChangeText={onChange} onBlur={() => onChange(clock(value) || value)}
        placeholder="07:00" maxLength={5} />}
      {field}
    </View>
    {open && <Modal transparent visible onRequestClose={() => setOpen(false)} animationType="fade">
      <View style={s.overlay}>
        <View style={s.panel}>
          <Text style={s.heading}>{label}</Text>
          <ScrollView key={hour ?? 'start'} keyboardShouldPersistTaps="handled">
            {time ? times() : calendar()}
          </ScrollView>
          <Choice width="100%" title={t('slotCancel')} onPress={() => setOpen(false)} />
        </View>
      </View>
    </Modal>}
  </>;
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  panel: { width: '95%', maxWidth: 420, maxHeight: '85%', backgroundColor: 'white', padding: 12, borderRadius: 18 },
  heading: { fontSize: 18, fontWeight: '700', textAlign: 'center', marginVertical: 10 },
  label: { marginTop: 12, marginBottom: 6, fontSize: 16, fontWeight: '600' },
  box: { flexDirection: 'row', alignItems: 'center', borderColor: '#b9c9bc', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12 },
  row: { flexDirection: 'row', flexGrow: 1, justifyContent: 'space-between', alignItems: 'center', minHeight: 50 },
  value: { flex: 1, fontSize: 17, color: '#19291f' },
  timeInput: {
    flex: 1, minWidth: 0, height: 50, padding: 0, margin: 0,
    fontSize: 17, color: '#19291f', textAlignVertical: 'center',
    includeFontPadding: false,
  },
  clockButton: { width: 44, height: 50, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  prompt: { textAlign: 'center', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 10 },
  day: { width: '14.28%', textAlign: 'center', color: '#526558', marginVertical: 6 },
  bold: { color: '#215831', fontWeight: '600', fontSize: 16 },
  active: { backgroundColor: '#236537' },
  white: { color: 'white' },
  muted: { color: '#a1aba3' },
});
