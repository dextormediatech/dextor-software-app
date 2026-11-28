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
  StyleSheet,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Check } from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import FormField from '@/components/ui/FormField';
import { toast } from '@/components/ui/ToastProvider';

const SERVICES = ['Software Development', 'Social Media Marketing'];
const STATUSES = ['On hold', 'Client'];

export default function LeadFormPage() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(Boolean(id));
  const [submitting, setSubmitting] = useState(false);

  const [organizationName, setOrganizationName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [interestedServices, setInterestedServices] = useState(['Software Development']);
  const [status, setStatus] = useState('On hold');

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await authFetch(ENDPOINTS.GET_LEADS);
        const data = await res.json();
        if (active && data.success && Array.isArray(data.data)) {
          const found = data.data.find((l) => l._id === String(id));
          if (found) {
            setOrganizationName(found.organizationName || '');
            setOwnerName(found.ownerName || '');
            setPhone(found.phone || '');
            setEmail(found.email || '');
            const initialServices =
              Array.isArray(found.interestedServices) && found.interestedServices.length > 0
                ? found.interestedServices
                : found.interestedService
                ? [found.interestedService]
                : ['Software Development'];
            setInterestedServices(initialServices);
            setStatus(found.status || 'On hold');
          }
        }
      } catch {
        // silent fallback
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const toggleService = (svc) => {
    setInterestedServices((prev) => {
      if (prev.includes(svc)) {
        if (prev.length === 1) {
          Alert.alert('Required', 'Please select at least one interested service.');
          return prev;
        }
        return prev.filter((s) => s !== svc);
      }
      return [...prev, svc];
    });
  };

  const handleSave = async () => {
    if (!organizationName.trim()) {
      Alert.alert('Organization Required', 'Please enter organization name.');
      return;
    }
    if (!ownerName.trim()) {
      Alert.alert('Owner Required', 'Please enter owner name.');
      return;
    }
    if (!phone.trim()) {
      Alert.alert('Phone Required', 'Please enter phone number.');
      return;
    }
    if (interestedServices.length === 0) {
      Alert.alert('Service Required', 'Please select at least one interested service.');
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        organizationName: organizationName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        interestedServices,
        status,
      };

      const url = isEdit ? ENDPOINTS.UPDATE_LEAD(id) : ENDPOINTS.CREATE_LEAD;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save lead');
      }

      toast.success(
        isEdit ? 'Lead Updated' : 'Lead Created',
        `${organizationName.trim()} saved successfully.`
      );
      router.back();
    } catch (err) {
      Alert.alert('Save Failed', err.message || 'Could not save lead.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.caramelDark} />
      </View>
    );
  }

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={s.backBtn}>
          <ArrowLeft size={20} color={C.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>
          {isEdit ? 'Edit Lead' : 'New Lead'}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <FormField
            label="Organization Name"
            value={organizationName}
            onChangeText={setOrganizationName}
            placeholder="e.g. Apex Tech Solutions"
            required
          />

          <FormField
            label="Owner Name"
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="e.g. Vikram Mehta"
            required
          />

          <FormField
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 98765 43210"
            keyboardType="phone-pad"
            required
          />

          <FormField
            label="Email Address (Optional)"
            value={email}
            onChangeText={setEmail}
            placeholder="contact@company.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={s.fieldLabel}>Interested Service (Select one or both) *</Text>
          <View style={s.chipsWrap}>
            {SERVICES.map((svc) => {
              const active = interestedServices.includes(svc);
              return (
                <TouchableOpacity
                  key={svc}
                  style={[s.chip, active && s.chipActive]}
                  onPress={() => toggleService(svc)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.chipText, active && s.chipTextActive]}>
                    {svc}
                  </Text>
                  {active ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={2.5} style={{ marginLeft: 6 }} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={s.fieldLabel}>Status *</Text>
          <View style={s.chipsWrap}>
            {STATUSES.map((st) => {
              const active = status === st;
              return (
                <TouchableOpacity
                  key={st}
                  style={[s.chip, active && s.chipActive]}
                  onPress={() => setStatus(st)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.chipText, active && s.chipTextActive]}>
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={s.footer}>
        <TouchableOpacity style={s.cancelBtn} onPress={() => router.back()}>
          <Text style={s.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={s.submitText}>
              {isEdit ? 'Update Lead' : 'Save Lead'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: 'Outfit-Bold', fontSize: 18, color: C.text },
  body: { padding: 16, paddingBottom: 32 },
  fieldLabel: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13,
    color: C.text,
    marginBottom: 8,
    marginTop: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  chipActive: {
    backgroundColor: C.caramelDark,
    borderColor: C.caramelDark,
  },
  chipText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13,
    color: C.textSub,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontFamily: 'Outfit-Bold',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  cancelBtn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: C.slateBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontFamily: 'Outfit-SemiBold', fontSize: 14, color: C.textSub },
  submitBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: C.caramelDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontFamily: 'Outfit-Bold', fontSize: 14, color: '#FFFFFF' },
});
