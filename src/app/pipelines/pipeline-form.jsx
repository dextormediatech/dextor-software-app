import React, { useState, useEffect, useMemo } from 'react';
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
import { ArrowLeft, BellRing } from 'lucide-react-native';

import { C, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached, invalidateCache } from '@/utils/cache';
import FormField from '@/components/ui/FormField';
import DatePickerField from '@/components/ui/DatePickerField';
import SearchablePickerModal from '@/components/ui/SearchablePickerModal';
import { toast } from '@/components/ui/ToastProvider';
import {
  schedulePipelineReminder,
  cancelPipelineReminder,
} from '@/utils/pipelineNotifications';

export default function PipelineFormPage() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(Boolean(id));
  const [submitting, setSubmitting] = useState(false);

  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [selectedPickerId, setSelectedPickerId] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [clientOrganization, setClientOrganization] = useState('');

  const [date, setDate] = useState(getTodayIso());
  const [occasion, setOccasion] = useState('');
  const [existingNotificationId, setExistingNotificationId] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getCached('clients'), getCached('leads')]).then(([cCached, lCached]) => {
      if (active && Array.isArray(cCached)) setClients(cCached);
      if (active && Array.isArray(lCached)) setLeads(lCached);
    });

    (async () => {
      try {
        const requests = [
          authFetch(ENDPOINTS.GET_CLIENTS).catch(() => null),
          authFetch(ENDPOINTS.GET_LEADS).catch(() => null),
        ];
        if (id) requests.push(authFetch(ENDPOINTS.GET_PIPELINES).catch(() => null));

        const [cRes, lRes, pRes] = await Promise.all(requests);
        if (cRes && cRes.ok) {
          const cData = await cRes.json();
          if (active && cData.success && Array.isArray(cData.data)) {
            setClients(cData.data);
            setCached('clients', cData.data);
          }
        }
        if (lRes && lRes.ok) {
          const lData = await lRes.json();
          if (active && lData.success && Array.isArray(lData.data)) {
            setLeads(lData.data);
            setCached('leads', lData.data);
          }
        }

        if (id && pRes && pRes.ok) {
          const pData = await pRes.json();
          if (active && pData.success && Array.isArray(pData.data)) {
            const found = pData.data.find((p) => p._id === String(id));
            if (found) {
              setDate(
                found.date
                  ? new Date(found.date).toISOString().split('T')[0]
                  : getTodayIso()
              );
              setOccasion(found.occasion || '');
              setSelectedClientId(found.clientId || '');
              if (found.clientId) setSelectedPickerId(`client_${found.clientId}`);
              setClientOrganization(found.clientOrganization || '');
              setExistingNotificationId(found.notificationId || '');
            }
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

  const organizationOptions = useMemo(() => {
    const clientItems = clients.map((c) => ({
      ...c,
      _pickerId: `client_${c._id}`,
      _type: 'Client',
      _orgName: c.organizationName || c.clientName || '',
      _ownerName: c.clientName || c.organizationName || '',
    }));
    const leadItems = leads.map((l) => ({
      ...l,
      _pickerId: `lead_${l._id}`,
      _type: 'Lead',
      _orgName: l.organizationName || l.ownerName || '',
      _ownerName: l.ownerName || l.organizationName || '',
    }));
    return [...clientItems, ...leadItems];
  }, [clients, leads]);

  const handleSelectOrganization = (item) => {
    setSelectedPickerId(item._pickerId || '');
    setSelectedClientId(item._type === 'Client' ? item._id || '' : '');
    setClientOrganization(item._orgName || '');
    const owner = item._ownerName || item._orgName || '';
    if ((!occasion.trim() || occasion.startsWith('Meeting with ')) && owner) {
      setOccasion(`Meeting with ${owner} at `);
    }
  };

  const handleSave = async () => {
    if (!date) {
      Alert.alert('Date Required', 'Please select a date for this pipeline.');
      return;
    }
    if (!occasion.trim()) {
      Alert.alert('Occasion Required', 'Please enter the meeting / occasion details.');
      return;
    }

    try {
      setSubmitting(true);

      if (existingNotificationId) {
        await cancelPipelineReminder(existingNotificationId);
      }

      const notificationId = await schedulePipelineReminder({
        date,
        occasion: occasion.trim(),
      });

      const payload = {
        date,
        occasion: occasion.trim(),
        clientId: selectedClientId || null,
        clientOrganization: clientOrganization.trim(),
        notificationId,
      };

      const url = isEdit
        ? ENDPOINTS.UPDATE_PIPELINE(id)
        : ENDPOINTS.CREATE_PIPELINE;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save pipeline');
      }

      invalidateCache('pipelines');
      toast.success(
        isEdit ? 'Pipeline Updated' : 'Pipeline Scheduled',
        notificationId
          ? 'Saved & reminder notification scheduled.'
          : 'Saved successfully.'
      );
      router.back();
    } catch (err) {
      Alert.alert('Save Failed', err.message || 'Could not save pipeline.');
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
          {isEdit ? 'Edit Pipeline' : 'New Pipeline'}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <DatePickerField
            label="Scheduled Date"
            value={date}
            onChange={setDate}
            required
          />

          <SearchablePickerModal
            label="Client / Lead Organization (Optional)"
            placeholder="Pick a client or lead to auto-fill occasion..."
            searchPlaceholder="Search client, lead, or owner..."
            items={organizationOptions}
            selectedId={selectedPickerId}
            onSelect={handleSelectOrganization}
            getId={(item) => item._pickerId}
            getLabel={(item) => `${item._orgName} (${item._type})`}
            getSubLabel={(item) => item._ownerName || ''}
            filterFn={(item, q) =>
              (item._orgName || '').toLowerCase().includes(q) ||
              (item._ownerName || '').toLowerCase().includes(q) ||
              (item._type || '').toLowerCase().includes(q)
            }
          />

          <FormField
            label="Occasion / Meeting Details"
            value={occasion}
            onChangeText={setOccasion}
            placeholder="e.g. Meeting with Acme Pvt Ltd at 7PM"
            multiline
            numberOfLines={3}
            required
          />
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
              {isEdit ? 'Update Pipeline' : 'Save Pipeline'}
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
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: C.caramelBg,
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
  },
  infoText: {
    flex: 1,
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.caramelText,
    lineHeight: 18,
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
