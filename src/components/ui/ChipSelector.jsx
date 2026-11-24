import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { C } from '@/constants/appTheme';

export default function ChipSelector({
  label,
  options,
  value,
  onSelect,
  error,
  required,
  capitalize = false,
}) {
  return (
    <View style={s.fieldWrap}>
      <Text style={s.label}>
        {label}
        {required ? <Text style={{ color: C.coral }}> *</Text> : null}
      </Text>
      <View style={s.optionsRow}>
        {options.map((opt) => {
          const selected = value === opt;
          const display = capitalize ? opt.charAt(0).toUpperCase() + opt.slice(1) : opt;
          return (
            <TouchableOpacity
              key={opt}
              style={[s.optChip, selected && s.optChipActive]}
              onPress={() => onSelect(opt)}
              activeOpacity={0.75}
            >
              <Text style={[s.optChipText, selected && s.optChipTextActive]}>
                {display}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {error ? <Text style={s.errorText}>{error}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  fieldWrap: {
    marginBottom: 14,
  },
  label: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.text,
    marginBottom: 6,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: C.inputBg,
    borderWidth: 1.2,
    borderColor: C.border,
  },
  optChipActive: {
    backgroundColor: C.caramelBg,
    borderColor: C.caramel,
  },
  optChipText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 12.5,
    color: C.textSub,
  },
  optChipTextActive: {
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
  errorText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11.5,
    color: C.coral,
    marginTop: 4,
  },
});
