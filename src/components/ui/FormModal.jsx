import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  Modal,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Switch,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { X, ArrowRight, ImagePlus, Check } from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import FormField from '@/components/ui/FormField';
import ChipSelector from '@/components/ui/ChipSelector';
import DatePickerField from '@/components/ui/DatePickerField';
import { toast } from '@/components/ui/ToastProvider';

/**
 * Reusable bottom-sheet form component.
 * Supports field types: 'text' (default), 'chips', 'switch', 'image', 'custom'.
 */
export default function FormModal({
  visible,
  title,
  subtitle,
  fields = [],
  initialValues = {},
  submitLabel = 'Save',
  submitting: controlledSubmitting,
  onClose,
  onSubmit,
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 680;
  const horizontalPad = width < 360 ? 16 : 22;

  const [form, setForm] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [internalSubmitting, setInternalSubmitting] = useState(false);

  const submitting = controlledSubmitting ?? internalSubmitting;

  useEffect(() => {
    if (visible) {
      setForm(initialValues);
      setErrors({});
    }
  }, [visible, initialValues]);

  const setField = (name) => (value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handlePickImage = async (fieldName) => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast.info('Permission Required', 'Allow photo access to upload an image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          const mime = asset.mimeType || 'image/jpeg';
          setField(fieldName)(`data:${mime};base64,${asset.base64}`);
        } else if (asset.uri) {
          setField(fieldName)(asset.uri);
        }
      }
    } catch {
      toast.error('Error', 'Unable to pick image right now.');
    }
  };

  const validateAll = () => {
    const nextErrors = {};
    for (const field of fields) {
      if (field.visibleWhen && !field.visibleWhen(form)) continue;

      const value = form[field.name];
      const strVal = typeof value === 'string' ? value.trim() : value;

      if (field.required && (strVal === '' || strVal === undefined || strVal === null)) {
        nextErrors[field.name] = field.requiredMessage || `${field.label} is required`;
        continue;
      }

      if (field.validate) {
        const customErr = field.validate(value, form);
        if (customErr) {
          nextErrors[field.name] = customErr;
        }
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePressSubmit = async () => {
    if (!validateAll() || !onSubmit) return;

    if (controlledSubmitting === undefined) {
      setInternalSubmitting(true);
      try {
        await onSubmit(form);
      } finally {
        setInternalSubmitting(false);
      }
    } else {
      onSubmit(form);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} onPress={onClose} activeOpacity={1} />

        <Animated.View
          entering={SlideInDown.duration(300)}
          style={[
            s.sheet,
            {
              maxWidth: isWide ? 580 : '100%',
              maxHeight: height * 0.88,
              paddingHorizontal: horizontalPad,
              borderRadius: isWide ? 24 : 0,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              marginBottom: isWide ? 24 : 0,
            },
          ]}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flexShrink: 1, width: '100%' }}
          >
            <View style={s.dragHandle} />

            {/* Sheet Header */}
            <View style={s.sheetHeader}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={s.sheetTitle}>{title}</Text>
                {subtitle ? <Text style={s.sheetSub}>{subtitle}</Text> : null}
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={s.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={16} color={C.textSub} />
              </TouchableOpacity>
            </View>

            {/* Dynamic Form Fields */}
            <ScrollView
              style={s.formScroll}
              contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >
              {fields.map((field, idx) => {
                if (field.visibleWhen && !field.visibleWhen(form)) return null;

                const fieldKey = `${field.name}-${idx}`;
                const value = form[field.name];
                const error = errors[field.name];
                const type = field.type || 'text';

                if (type === 'chips') {
                  return (
                    <ChipSelector
                      key={fieldKey}
                      label={field.label}
                      options={field.options || []}
                      value={value}
                      onSelect={setField(field.name)}
                      error={error}
                      required={field.required}
                      capitalize={field.capitalize}
                    />
                  );
                }

                if (type === 'date') {
                  return (
                    <DatePickerField
                      key={fieldKey}
                      label={field.label}
                      value={value}
                      onChange={setField(field.name)}
                      required={field.required}
                      error={error}
                    />
                  );
                }

                if (type === 'switch') {
                  const activeColor = field.activeColor || C.caramel;
                  const trackActiveColor = field.trackColor || C.caramelBorder;
                  return (
                    <View key={fieldKey} style={s.switchCard}>
                      <View style={{ flex: 1, paddingRight: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          {field.icon || null}
                          <Text style={s.switchTitle}>{field.label}</Text>
                        </View>
                        {field.subtitle ? (
                          <Text style={s.switchSub}>{field.subtitle}</Text>
                        ) : null}
                      </View>
                      <Switch
                        value={Boolean(value)}
                        onValueChange={setField(field.name)}
                        trackColor={{ false: C.border, true: trackActiveColor }}
                        thumbColor={value ? activeColor : '#F4F4F5'}
                      />
                    </View>
                  );
                }

                if (type === 'navPermissions') {
                  const navMap = value && typeof value === 'object' ? value : {};
                  const options = field.options || [];

                  const toggleParent = (opt) => {
                    const children = Array.isArray(opt.children) ? opt.children : [];
                    const currentActive =
                      children.length > 0
                        ? children.some((c) => Boolean(navMap[c.key])) || Boolean(navMap[opt.key])
                        : Boolean(navMap[opt.key]);
                    const nextVal = !currentActive;
                    const next = { ...navMap, [opt.key]: nextVal };
                    for (const child of children) {
                      next[child.key] = nextVal;
                    }
                    setField(field.name)(next);
                  };

                  const toggleChild = (parentOpt, childOpt) => {
                    const nextChildVal = !navMap[childOpt.key];
                    const next = { ...navMap, [childOpt.key]: nextChildVal };
                    const siblings = parentOpt.children || [];
                    // Ensure sibling keys are explicitly boolean so backend knows child granularity is active
                    for (const sib of siblings) {
                      if (!(sib.key in next)) {
                        next[sib.key] = Boolean(navMap[parentOpt.key]);
                      }
                    }
                    next[childOpt.key] = nextChildVal;
                    next[parentOpt.key] = siblings.some((s) => Boolean(next[s.key]));
                    setField(field.name)(next);
                  };

                  const setAll = (flag) => {
                    const next = {};
                    options.forEach((opt) => {
                      next[opt.key] = flag;
                      if (Array.isArray(opt.children)) {
                        opt.children.forEach((c) => {
                          next[c.key] = flag;
                        });
                      }
                    });
                    setField(field.name)(next);
                  };

                  return (
                    <View key={fieldKey} style={s.navPermWrap}>
                      <View style={s.navPermHeader}>
                        <Text style={s.imageLabel}>{field.label}</Text>
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                          <TouchableOpacity onPress={() => setAll(true)} hitSlop={6}>
                            <Text style={s.navPermAction}>Select All</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => setAll(false)} hitSlop={6}>
                            <Text style={[s.navPermAction, { color: C.textSub }]}>Clear</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                      {field.helperText ? (
                        <Text style={[s.imageHint, { marginBottom: 8 }]}>{field.helperText}</Text>
                      ) : null}
                      <View style={s.navPermGrid}>
                        {options.map((opt) => {
                          const children = Array.isArray(opt.children) ? opt.children : [];
                          const enabled =
                            children.length > 0
                              ? children.some((c) => Boolean(navMap[c.key])) || Boolean(navMap[opt.key])
                              : Boolean(navMap[opt.key]);

                          if (children.length === 0) {
                            return (
                              <TouchableOpacity
                                key={opt.key}
                                style={[s.navPermChip, enabled && s.navPermChipActive]}
                                onPress={() => toggleParent(opt)}
                                activeOpacity={0.75}
                              >
                                <View style={[s.navPermCheck, enabled && s.navPermCheckActive]}>
                                  {enabled ? <Check size={10} color="#FFFFFF" strokeWidth={3} /> : null}
                                </View>
                                <Text
                                  style={[
                                    s.navPermChipText,
                                    enabled && s.navPermChipTextActive,
                                  ]}
                                >
                                  {opt.label}
                                </Text>
                              </TouchableOpacity>
                            );
                          }

                          return (
                            <View key={opt.key} style={s.navPermGroup}>
                              <TouchableOpacity
                                style={[s.navPermChip, enabled && s.navPermChipActive, { alignSelf: 'flex-start' }]}
                                onPress={() => toggleParent(opt)}
                                activeOpacity={0.75}
                              >
                                <View style={[s.navPermCheck, enabled && s.navPermCheckActive]}>
                                  {enabled ? <Check size={10} color="#FFFFFF" strokeWidth={3} /> : null}
                                </View>
                                <Text
                                  style={[
                                    s.navPermChipText,
                                    enabled && s.navPermChipTextActive,
                                  ]}
                                >
                                  {opt.label}
                                </Text>
                              </TouchableOpacity>

                              <View style={s.navPermChildrenRow}>
                                {children.map((child) => {
                                  const childEnabled =
                                    child.key in navMap
                                      ? Boolean(navMap[child.key])
                                      : Boolean(navMap[opt.key]);
                                  return (
                                    <TouchableOpacity
                                      key={child.key}
                                      style={[
                                        s.navPermSubChip,
                                        childEnabled && s.navPermChipActive,
                                      ]}
                                      onPress={() => toggleChild(opt, child)}
                                      activeOpacity={0.75}
                                    >
                                      <View
                                        style={[
                                          s.navPermCheck,
                                          childEnabled && s.navPermCheckActive,
                                        ]}
                                      >
                                        {childEnabled ? (
                                          <Check size={10} color="#FFFFFF" strokeWidth={3} />
                                        ) : null}
                                      </View>
                                      <Text
                                        style={[
                                          s.navPermSubText,
                                          childEnabled && s.navPermChipTextActive,
                                        ]}
                                      >
                                        {child.label}
                                      </Text>
                                    </TouchableOpacity>
                                  );
                                })}
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  );
                }

                if (type === 'image') {
                  return (
                    <View key={fieldKey} style={s.imageWrap}>
                      <Text style={s.imageLabel}>{field.label}</Text>
                      <View style={s.imagePickerRow}>
                        <TouchableOpacity
                          style={s.imagePreviewBox}
                          onPress={() => handlePickImage(field.name)}
                          activeOpacity={0.8}
                        >
                          {value ? (
                            <Image
                              source={{ uri: value }}
                              style={s.imagePreviewImg}
                              resizeMode="cover"
                            />
                          ) : (
                            <ImagePlus size={20} color={C.caramelText} />
                          )}
                        </TouchableOpacity>
                        <View style={{ flex: 1, gap: 6 }}>
                          {field.helperText ? (
                            <Text style={s.imageHint}>{field.helperText}</Text>
                          ) : null}
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={s.imageBtn}
                              onPress={() => handlePickImage(field.name)}
                              activeOpacity={0.8}
                            >
                              <Text style={s.imageBtnText}>
                                {value
                                  ? field.changeLabel || 'Change'
                                  : field.uploadLabel || 'Upload'}
                              </Text>
                            </TouchableOpacity>
                            {value ? (
                              <TouchableOpacity
                                style={s.imageRemoveBtn}
                                onPress={() => setField(field.name)('')}
                                activeOpacity={0.8}
                              >
                                <Text style={s.imageRemoveText}>Remove</Text>
                              </TouchableOpacity>
                            ) : null}
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                }

                if (type === 'custom' && field.render) {
                  return (
                    <View key={fieldKey}>
                      {field.render({
                        value,
                        onChange: setField(field.name),
                        form,
                        setField,
                        error,
                      })}
                    </View>
                  );
                }

                const rightActionNode =
                  field.rightAction && typeof field.rightAction === 'object' && field.rightAction.label ? (
                    <TouchableOpacity
                      onPress={() => field.rightAction.onPress({ form, setField })}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Text style={s.quickAction}>{field.rightAction.label}</Text>
                    </TouchableOpacity>
                  ) : (
                    field.rightAction
                  );

                return (
                  <FormField
                    key={fieldKey}
                    label={field.label}
                    icon={field.icon}
                    value={value !== undefined && value !== null ? String(value) : ''}
                    onChangeText={setField(field.name)}
                    placeholder={field.placeholder}
                    secureTextEntry={field.secureTextEntry}
                    keyboardType={field.keyboardType}
                    autoCapitalize={field.autoCapitalize || 'none'}
                    error={error}
                    required={field.required}
                    helperText={field.helperText}
                    rightAction={rightActionNode}
                    multiline={field.multiline}
                    numberOfLines={field.numberOfLines}
                  />
                );
              })}

              {/* Submit CTA */}
              <TouchableOpacity
                style={[s.submitBtn, submitting && { opacity: 0.8 }]}
                onPress={handlePressSubmit}
                activeOpacity={0.88}
                disabled={submitting}
              >
                <LinearGradient
                  colors={[C.caramel, C.caramelDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.submitGrad}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={s.submitText}>{submitLabel}</Text>
                      <ArrowRight
                        size={15}
                        color="#FFFFFF"
                        strokeWidth={2.2}
                        style={{ marginLeft: 6 }}
                      />
                    </View>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={{ height: insets.bottom + 24 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(17, 22, 37, 0.45)' },
  sheet: {
    width: '100%',
    maxWidth: 600,
    backgroundColor: C.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
    paddingHorizontal: 22,
    maxHeight: '90%',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
  },
  sheetTitle: { fontFamily: 'Outfit-Bold', fontSize: 20, color: C.text },
  sheetSub: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub, marginTop: 2 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScroll: { flexGrow: 0 },
  quickAction: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  switchTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 13.5, color: C.text },
  switchSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub, marginTop: 2 },
  imageWrap: { marginBottom: 14 },
  imageLabel: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text, marginBottom: 6 },
  imagePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: C.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
  },
  imagePreviewBox: {
    width: 62,
    height: 62,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: C.caramelBg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: C.caramelBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePreviewImg: { width: '100%', height: '100%' },
  imageHint: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub, lineHeight: 16 },
  imageBtn: {
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
  },
  imageBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
  imageRemoveBtn: {
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
  },
  imageRemoveText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.danger },
  navPermWrap: { marginBottom: 14 },
  navPermHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  navPermAction: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.caramelText },
  navPermGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  navPermChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
  },
  navPermChipActive: {
    backgroundColor: C.caramelBg,
    borderColor: C.caramel,
  },
  navPermCheck: {
    width: 15,
    height: 15,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: C.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navPermCheckActive: {
    backgroundColor: C.caramel,
    borderColor: C.caramel,
  },
  navPermChipText: { fontFamily: 'Outfit-Medium', fontSize: 12, color: C.textSub },
  navPermChipTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  navPermGroup: {
    width: '100%',
    backgroundColor: C.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 10,
    gap: 8,
  },
  navPermChildrenRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingLeft: 8,
  },
  navPermSubChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.border,
  },
  navPermSubText: { fontFamily: 'Outfit-Medium', fontSize: 11.5, color: C.textSub },
  submitBtn: { marginTop: 10, borderRadius: 14, overflow: 'hidden' },
  submitGrad: { paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  submitText: { fontFamily: 'Outfit-Bold', fontSize: 15, color: '#FFFFFF', letterSpacing: 0.3 },
});
