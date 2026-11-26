import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { C } from '@/constants/appTheme';

export default function FormField({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  error,
  required,
  helperText,
  rightAction,
  multiline = false,
  numberOfLines = 4,
}) {
  const [focused, setFocused] = useState(false);
  const [showPass, setShowPass] = useState(false);

  return (
    <View style={s.fieldWrap}>
      <View style={s.labelRow}>
        <Text style={s.label}>
          {label}
          {required ? <Text style={{ color: C.coral }}> *</Text> : null}
        </Text>
        {rightAction || null}
      </View>

      <View
        style={[
          s.inputWrap,
          multiline && s.inputWrapMultiline,
          focused && s.inputFocused,
          error && s.inputError,
        ]}
      >
        {icon ? <View style={[s.iconWrap, multiline && { marginTop: 2 }]}>{icon}</View> : null}
        <TextInput
          style={[s.input, multiline && s.inputMultiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={C.textMuted}
          secureTextEntry={secureTextEntry && !showPass}
          keyboardType={keyboardType || 'default'}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {secureTextEntry ? (
          <TouchableOpacity
            onPress={() => setShowPass((p) => !p)}
            style={s.eyeBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {showPass ? (
              <EyeOff size={16} color={C.textSub} />
            ) : (
              <Eye size={16} color={C.textSub} />
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      {helperText && !error ? <Text style={s.helperText}>{helperText}</Text> : null}
      {error ? <Text style={s.errorText}>{error}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  fieldWrap: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.text,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.inputBg,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: C.border,
    paddingHorizontal: 13,
    height: 46,
  },
  inputWrapMultiline: {
    height: undefined,
    minHeight: 100,
    alignItems: 'flex-start',
    paddingVertical: 11,
  },
  inputFocused: {
    borderColor: C.caramel,
    backgroundColor: '#FFFFFF',
  },
  inputError: {
    borderColor: C.coral,
    backgroundColor: '#FFF9F8',
  },
  iconWrap: {
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontFamily: 'Outfit-Regular',
    fontSize: 14,
    color: C.text,
  },
  inputMultiline: {
    minHeight: 78,
  },
  eyeBtn: {
    paddingLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  helperText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textMuted,
    marginTop: 4,
  },
  errorText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11.5,
    color: C.coral,
    marginTop: 4,
  },
});
