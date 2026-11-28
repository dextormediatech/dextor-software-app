import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
  Switch,
  StyleSheet,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeft,
  Building2,
  User,
  Phone,
  Mail,
  Calendar,
  Repeat,
  Sparkles,
  ImagePlus,
  Trash2,
} from 'lucide-react-native';

import { C, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { invalidateCache } from '@/utils/cache';
import FormField from '@/components/ui/FormField';
import { toast } from '@/components/ui/ToastProvider';

const ORG_TYPES = ['Startup', 'Enterprise', 'E-Commerce', 'Healthcare', 'SaaS', 'Real Estate', 'Education'];
const FREQUENCIES = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ClientFormPage() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(Boolean(id));
  const [submitting, setSubmitting] = useState(false);

  const [clientLogo, setClientLogo] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState('Startup');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [onboardingDate, setOnboardingDate] = useState(getTodayIso());
  const [isRecurringService, setIsRecurringService] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState('Monthly');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await authFetch(ENDPOINTS.GET_CLIENT(String(id)));
        const data = await res.json();
        if (active && data.success && data.data) {
          const cl = data.data;
          setClientLogo(cl.clientLogo || '');
          setOrganizationName(cl.organizationName || '');
          setOrganizationType(cl.organizationType || 'Startup');
          setClientName(cl.clientName || '');
          setClientPhone(cl.clientPhone || '');
          setClientEmail(cl.clientEmail || '');
          setOnboardingDate(
            cl.onboardingDate
              ? new Date(cl.onboardingDate).toISOString().split('T')[0]
              : getTodayIso()
          );
          setIsRecurringService(Boolean(cl.isRecurringService));
          setRecurringFrequency(
            cl.recurring_frequency === 'Quaterly'
              ? 'Quarterly'
              : cl.recurring_frequency || 'Monthly'
          );
          setIsActive(cl.isActive !== false);
        }
      } catch {
        toast.error('Load Error', 'Unable to fetch client details.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const handlePickLogo = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Please allow photo library access to upload a logo.');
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
          setClientLogo(`data:${mime};base64,${asset.base64}`);
        } else if (asset.uri) {
          setClientLogo(asset.uri);
        }
      }
    } catch {
      toast.error('Picker Error', 'Could not select image.');
    }
  };

  const handleSave = async () => {
    if (!organizationName.trim()) {
      Alert.alert('Organization Required', 'Please enter organization name.');
      return;
    }
    if (!organizationType.trim()) {
      Alert.alert('Type Required', 'Please enter or select organization type.');
      return;
    }
    if (!clientName.trim()) {
      Alert.alert('Contact Required', 'Please enter client contact name.');
      return;
    }
    if (!clientPhone.trim()) {
      Alert.alert('Phone Required', 'Please enter client phone number.');
      return;
    }
    if (clientEmail.trim() && !EMAIL_REGEX.test(clientEmail.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid client email address.');
      return;
    }
    if (!onboardingDate.trim()) {
      Alert.alert('Date Required', 'Please enter onboarding date (YYYY-MM-DD).');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        organizationName: organizationName.trim(),
        organizationType: organizationType.trim(),
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        clientEmail: clientEmail.trim() || undefined,
        clientLogo: clientLogo || (isEdit ? '' : undefined),
        isRecurringService,
        recurring_frequency: isRecurringService ? recurringFrequency : undefined,
        onboardingDate: onboardingDate.trim(),
        isActive,
      };

      const url = isEdit ? ENDPOINTS.UPDATE_CLIENT(String(id)) : ENDPOINTS.ONBOARD_CLIENT;
      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to save client details.');
      }

      await invalidateCache('clients');

      if (isEdit) {
        toast.success('Updated', `${payload.organizationName} has been updated.`);
      } else {
        const emailNote = payload.clientEmail
          ? data.welcomeEmailSent
            ? ` Welcome mail sent to ${payload.clientEmail}.`
            : ' Welcome email skipped (check SMTP settings).'
          : '';
        toast.success(
          'Client Onboarded',
          `${payload.organizationName} is now part of Dextor MediaTech!${emailNote}`
        );
      }

      router.back();
    } catch (err) {
      toast.error(
        isEdit ? 'Update Failed' : 'Onboarding Failed',
        err.message || 'Could not reach server. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={s.backBtn}>
          <ArrowLeft size={20} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>
            {isEdit ? 'Edit Client Details' : 'Onboard New Client'}
          </Text>
          <Text style={s.headerSub}>
            {isEdit
              ? 'Update organization profile & retainer status'
              : 'Add partner details — Welcome Mail sent if email provided'}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.caramel} />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={s.scrollContent}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={true}
          >
            {/* Client Logo */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>CLIENT LOGO</Text>
              <View style={s.logoRow}>
                {clientLogo ? (
                  <Image source={{ uri: clientLogo }} style={s.logoPreview} />
                ) : (
                  <View style={s.logoPlaceholder}>
                    <Building2 size={22} color={C.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={s.logoBtn}
                      onPress={handlePickLogo}
                      activeOpacity={0.8}
                    >
                      <ImagePlus size={14} color={C.caramelText} />
                      <Text style={s.logoBtnText}>
                        {clientLogo ? 'Change Logo' : 'Upload Logo'}
                      </Text>
                    </TouchableOpacity>
                    {clientLogo ? (
                      <TouchableOpacity
                        style={s.removeLogoBtn}
                        onPress={() => setClientLogo('')}
                        activeOpacity={0.8}
                      >
                        <Trash2 size={14} color={C.coralText} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <Text style={s.helperText}>Upload brand mark or company logo (optional).</Text>
                </View>
              </View>
            </View>

            <FormField
              label="ORGANIZATION NAME *"
              placeholder="e.g. Lumina Health"
              value={organizationName}
              onChangeText={setOrganizationName}
              icon={<Building2 size={15} color={C.textSub} />}
              autoCapitalize="words"
            />

            {/* Organization Type Chips + Input */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>ORGANIZATION TYPE *</Text>
              <View style={s.chipsWrap}>
                {ORG_TYPES.map((type) => {
                  const active = organizationType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => setOrganizationType(type)}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.chipText, active && s.chipTextActive]}>{type}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <FormField
              label="CUSTOM / SELECTED TYPE"
              placeholder="e.g. Healthcare, FinTech"
              value={organizationType}
              onChangeText={setOrganizationType}
              icon={<Building2 size={14} color={C.textMuted} />}
              autoCapitalize="words"
            />

            <FormField
              label="CLIENT CONTACT NAME *"
              placeholder="e.g. Aarav Mehta"
              value={clientName}
              onChangeText={setClientName}
              icon={<User size={15} color={C.textSub} />}
              autoCapitalize="words"
            />

            <FormField
              label="CLIENT PHONE *"
              placeholder="10-digit mobile number"
              value={clientPhone}
              onChangeText={setClientPhone}
              icon={<Phone size={15} color={C.textSub} />}
              keyboardType="phone-pad"
            />

            <FormField
              label="CLIENT EMAIL"
              placeholder="client@company.com (optional)"
              value={clientEmail}
              onChangeText={setClientEmail}
              icon={<Mail size={15} color={C.textSub} />}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {!isEdit ? (
              <Text style={[s.helperText, { marginTop: -8 }]}>
                If provided, Dextor MediaTech sends an automated Welcome Mail.
              </Text>
            ) : null}

            <FormField
              label="ONBOARDING DATE (YYYY-MM-DD) *"
              placeholder="YYYY-MM-DD"
              value={onboardingDate}
              onChangeText={setOnboardingDate}
              icon={<Calendar size={15} color={C.textSub} />}
            />

            {/* Recurring Retainer Switch */}
            <View style={s.switchCard}>
              <View style={s.switchLeft}>
                <View style={s.switchTitleRow}>
                  <Repeat size={14} color={C.caramelText} />
                  <Text style={s.switchTitle}>Recurring Retainer</Text>
                </View>
                <Text style={s.switchSub}>
                  Enable for ongoing monthly, quarterly, or annual billing
                </Text>
              </View>
              <Switch
                value={isRecurringService}
                onValueChange={setIsRecurringService}
                trackColor={{ false: C.border, true: C.caramelBorder }}
                thumbColor={isRecurringService ? C.caramel : '#F8FAFC'}
              />
            </View>

            {isRecurringService ? (
              <View style={s.sectionBlock}>
                <Text style={s.fieldLabel}>BILLING FREQUENCY</Text>
                <View style={s.chipsWrap}>
                  {FREQUENCIES.map((freq) => {
                    const active = recurringFrequency === freq;
                    return (
                      <TouchableOpacity
                        key={freq}
                        style={[s.chip, active && s.chipActive]}
                        onPress={() => setRecurringFrequency(freq)}
                        activeOpacity={0.8}
                      >
                        <Text style={[s.chipText, active && s.chipTextActive]}>{freq}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* Active Status Switch */}
            <View style={s.switchCard}>
              <View style={s.switchLeft}>
                <View style={s.switchTitleRow}>
                  <Sparkles size={14} color={C.emerald} />
                  <Text style={s.switchTitle}>Active Client Status</Text>
                </View>
                <Text style={s.switchSub}>
                  Mark whether this engagement is currently active
                </Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: C.border, true: C.emeraldBorder }}
                thumbColor={isActive ? C.emerald : '#F8FAFC'}
              />
            </View>

            <TouchableOpacity
              style={[s.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleSave}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={s.submitText}>
                  {isEdit ? 'Save Client Changes' : 'Onboard Client'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    gap: 12,
    backgroundColor: C.card,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: 'Outfit-Bold', fontSize: 18, color: C.text },
  headerSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: {
    flexGrow: 1,
    padding: 18,
    paddingBottom: 90,
    gap: 14,
  },
  sectionBlock: { gap: 7 },
  fieldLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11.5,
    color: C.textSub,
    letterSpacing: 0.6,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
  },
  logoPreview: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: C.inputBg,
  },
  logoPlaceholder: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  logoBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.caramelText,
  },
  removeLogoBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: C.coralBg,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  helperText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textMuted,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipActive: {
    backgroundColor: C.caramelBg,
    borderColor: C.caramel,
  },
  chipText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 12.5,
    color: C.textSub,
  },
  chipTextActive: {
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 12,
  },
  switchLeft: { flex: 1, gap: 3 },
  switchTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 14, color: C.text },
  switchSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  submitBtn: {
    backgroundColor: C.caramel,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { fontFamily: 'Outfit-Bold', fontSize: 15, color: '#FFFFFF' },
});
