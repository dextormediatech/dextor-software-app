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
  Switch,
  Modal,
  FlatList,
  TextInput,
  Image,
  StyleSheet,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeft,
  ArrowRight,
  User,
  Phone,
  Mail,
  Calendar,
  Repeat,
  Sparkles,
  Building2,
  ChevronDown,
  Search,
  X,
  Check,
  ImagePlus,
  Trash2,
} from 'lucide-react-native';

import { C, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { invalidateCache } from '@/utils/cache';
import FormField from '@/components/ui/FormField';
import DatePickerField from '@/components/ui/DatePickerField';
import { toast } from '@/components/ui/ToastProvider';

const FREQUENCIES = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ORG_TYPES = ['Startup', 'Enterprise', 'E-Commerce', 'Healthcare', 'SaaS', 'Real Estate', 'Education'];
const PROJECT_SERVICES = ['Digital Marketing', 'Software Development'];
const PROJECT_STATUSES = ['On hold', 'In process', 'Completed'];
const PAYMENT_STATUSES = ['Unpaid', 'Partial', 'Paid'];

export default function ClientFormPage() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(Boolean(id));
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [createdClientId, setCreatedClientId] = useState(null);

  // Step 1: Client Details
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [onboardingDate, setOnboardingDate] = useState(getTodayIso());
  const [isRecurringService, setIsRecurringService] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState('Monthly');
  const [isActive, setIsActive] = useState(true);

  // Step 2: Project Details (for new client onboarding)
  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState('Startup');
  const [organizationLogo, setOrganizationLogo] = useState('');
  const [assignees, setAssignees] = useState([]);
  const [selectedAssignee, setSelectedAssignee] = useState(null);
  const [assigneeModalOpen, setAssigneeModalOpen] = useState(false);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [staffAmount, setStaffAmount] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [timeline, setTimeline] = useState('');
  const [service, setService] = useState('Digital Marketing');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState('In process');
  const [paymentStatus, setPaymentStatus] = useState('Unpaid');
  const [paymentAmount, setPaymentAmount] = useState('');

  useEffect(() => {
    if (isEdit) return;
    let active = true;
    authFetch(ENDPOINTS.GET_ASSIGNEES)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data)) {
          setAssignees(json.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isEdit]);

  const filteredAssignees = useMemo(() => {
    const q = assigneeSearch.trim().toLowerCase();
    if (!q) return assignees;
    return assignees.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.designation || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
    );
  }, [assignees, assigneeSearch]);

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

  const validateClientStep = () => {
    if (!clientName.trim()) {
      Alert.alert('Contact Required', 'Please enter client contact name.');
      return false;
    }
    if (!clientPhone.trim()) {
      Alert.alert('Phone Required', 'Please enter client phone number.');
      return false;
    }
    if (clientEmail.trim() && !EMAIL_REGEX.test(clientEmail.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid client email address.');
      return false;
    }
    if (!onboardingDate.trim()) {
      Alert.alert('Date Required', 'Please enter onboarding date (YYYY-MM-DD).');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (!validateClientStep()) return;
    setStep(2);
  };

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
          setOrganizationLogo(`data:${mime};base64,${asset.base64}`);
        } else if (asset.uri) {
          setOrganizationLogo(asset.uri);
        }
      }
    } catch {
      toast.error('Picker Error', 'Could not select image.');
    }
  };

  const handlePaymentStatusChange = (nextStatus) => {
    setPaymentStatus(nextStatus);
    if (nextStatus === 'Unpaid') {
      setPaymentAmount('');
    } else if (nextStatus === 'Paid' && amount.trim()) {
      setPaymentAmount(amount.trim());
    }
  };

  const isPaymentAmountActive = paymentStatus === 'Partial' || paymentStatus === 'Paid';

  const handleSave = async (skipProject = false) => {
    if (!validateClientStep()) return;

    let numericAmount = 0;
    let numericPaymentAmount = 0;

    if (!isEdit && !skipProject) {
      if (!projectTitle.trim()) {
        Alert.alert('Title Required', 'Please enter the project title.');
        return;
      }
      if (!timeline.trim()) {
        Alert.alert('Timeline Required', 'Please enter the project timeline.');
        return;
      }
      numericAmount = Number(amount);
      if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount < 0) {
        Alert.alert('Amount Required', 'Please enter a valid project amount.');
        return;
      }
      if (isPaymentAmountActive) {
        numericPaymentAmount = Number(paymentAmount);
        if (
          paymentStatus === 'Partial' &&
          (!paymentAmount.trim() || !Number.isFinite(numericPaymentAmount) || numericPaymentAmount <= 0)
        ) {
          Alert.alert(
            'Payment Amount Required',
            'Please enter a payment amount greater than 0 for Partial payment.'
          );
          return;
        }
        if (
          paymentStatus === 'Paid' &&
          (!paymentAmount.trim() || !Number.isFinite(numericPaymentAmount) || numericPaymentAmount <= 0)
        ) {
          numericPaymentAmount = numericAmount;
        }
      }
    }

    try {
      setSubmitting(true);
      const clientPayload = {
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        clientEmail: clientEmail.trim() || undefined,
        isRecurringService,
        recurring_frequency: isRecurringService ? recurringFrequency : undefined,
        onboardingDate: onboardingDate.trim(),
        isActive,
      };

      let targetClientId = isEdit ? String(id) : createdClientId;
      let clientData = null;

      if (!targetClientId) {
        const res = await authFetch(ENDPOINTS.ONBOARD_CLIENT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(clientPayload),
        });
        clientData = await res.json();
        if (!res.ok || !clientData.success) {
          throw new Error(clientData.message || 'Unable to save client details.');
        }
        targetClientId = clientData.data?._id;
        setCreatedClientId(targetClientId);
      } else if (isEdit) {
        const res = await authFetch(ENDPOINTS.UPDATE_CLIENT(String(id)), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(clientPayload),
        });
        clientData = await res.json();
        if (!res.ok || !clientData.success) {
          throw new Error(clientData.message || 'Unable to update client details.');
        }
      }

      if (!isEdit && !skipProject && targetClientId) {
        const projectPayload = {
          clientId: targetClientId,
          organizationName: organizationName.trim(),
          organizationType: organizationType.trim(),
          organizationLogo: organizationLogo || undefined,
          assignedTo: selectedAssignee?._id || null,
          staffAmount:
            selectedAssignee?.salaryType === 'project_based'
              ? Math.max(0, Number(staffAmount) || 0)
              : 0,
          projectTitle: projectTitle.trim(),
          projectDescription: projectDescription.trim(),
          timeline: timeline.trim(),
          service,
          amount: numericAmount,
          status,
          paymentStatus,
          paymentAmount: isPaymentAmountActive ? numericPaymentAmount : 0,
        };

        const pRes = await authFetch(ENDPOINTS.CREATE_PROJECT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(projectPayload),
        });
        const pData = await pRes.json();
        if (!pRes.ok || !pData.success) {
          throw new Error(pData.message || 'Client saved, but project creation failed.');
        }
      }

      await Promise.all([invalidateCache('clients'), invalidateCache('projects')]);

      if (isEdit) {
        toast.success('Updated', `${clientPayload.clientName} has been updated.`);
      } else {
        const emailNote = clientPayload.clientEmail
          ? clientData?.welcomeEmailSent
            ? ` Welcome mail sent to ${clientPayload.clientEmail}.`
            : ''
          : '';
        toast.success(
          skipProject ? 'Client Onboarded' : 'Client & Project Onboarded',
          skipProject
            ? `${clientPayload.clientName} is now part of Dextor MediaTech!${emailNote}`
            : `${clientPayload.clientName} & "${projectTitle.trim()}" added!${emailNote}`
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
        <TouchableOpacity
          onPress={() => {
            if (!isEdit && step === 2) {
              setStep(1);
            } else {
              router.back();
            }
          }}
          hitSlop={10}
          style={s.backBtn}
        >
          <ArrowLeft size={20} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>
            {isEdit
              ? 'Edit Client Details'
              : step === 1
                ? 'Onboard Client (1/2)'
                : 'Add First Project (2/2)'}
          </Text>
          <Text style={s.headerSub}>
            {isEdit
              ? 'Update organization profile & retainer status'
              : step === 1
                ? 'Step 1: Enter client contact & retainer details'
                : `Step 2: Project details for ${clientName.trim() || 'new client'}`}
          </Text>
        </View>
      </View>

      {!isEdit && (
        <View style={s.stepperWrap}>
          <TouchableOpacity
            style={[s.stepPill, step === 1 && s.stepPillActive, step > 1 && s.stepPillDone]}
            onPress={() => setStep(1)}
            activeOpacity={0.8}
          >
            <View style={[s.stepNum, step === 1 && s.stepNumActive, step > 1 && s.stepNumDone]}>
              {step > 1 ? (
                <Check size={11} color="#FFFFFF" strokeWidth={3} />
              ) : (
                <Text style={[s.stepNumText, step === 1 && s.stepNumTextActive]}>1</Text>
              )}
            </View>
            <Text style={[s.stepLabel, step === 1 && s.stepLabelActive]}>Client Details</Text>
          </TouchableOpacity>

          <View style={[s.stepLine, step === 2 && s.stepLineActive]} />

          <TouchableOpacity
            style={[s.stepPill, step === 2 && s.stepPillActive]}
            onPress={() => {
              if (step === 1) handleNextStep();
            }}
            activeOpacity={0.8}
          >
            <View style={[s.stepNum, step === 2 && s.stepNumActive]}>
              <Text style={[s.stepNumText, step === 2 && s.stepNumTextActive]}>2</Text>
            </View>
            <Text style={[s.stepLabel, step === 2 && s.stepLabelActive]}>Add Project</Text>
          </TouchableOpacity>
        </View>
      )}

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
            {(isEdit || step === 1) ? (
              <>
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

                <DatePickerField
                  label="ONBOARDING DATE"
                  required
                  value={onboardingDate}
                  onChange={setOnboardingDate}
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

                {isEdit ? (
                  <TouchableOpacity
                    style={[s.submitBtn, submitting && { opacity: 0.7 }]}
                    onPress={() => handleSave(true)}
                    disabled={submitting}
                    activeOpacity={0.85}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={s.submitText}>Save Client Changes</Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View style={{ gap: 10, marginTop: 6 }}>
                    <TouchableOpacity
                      style={s.submitBtn}
                      onPress={handleNextStep}
                      activeOpacity={0.85}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={s.submitText}>Next: Add Project</Text>
                        <ArrowRight size={17} color="#FFFFFF" />
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={s.skipBtn}
                      onPress={() => handleSave(true)}
                      disabled={submitting}
                      activeOpacity={0.8}
                    >
                      {submitting ? (
                        <ActivityIndicator size="small" color={C.caramelText} />
                      ) : (
                        <Text style={s.skipBtnText}>Skip Project &amp; Save Client Only</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </>
            ) : (
              <>
                <View style={s.clientSummaryCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.clientSummaryLabel}>CLIENT</Text>
                    <Text style={s.clientSummaryName}>{clientName.trim()}</Text>
                    <Text style={s.clientSummarySub}>
                      {clientPhone.trim()}
                      {clientEmail.trim() ? ` • ${clientEmail.trim()}` : ''}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={s.editStepBtn}
                    onPress={() => setStep(1)}
                    activeOpacity={0.8}
                  >
                    <Text style={s.editStepBtnText}>Edit</Text>
                  </TouchableOpacity>
                </View>

                {/* Organization Logo */}
                <View style={s.sectionBlock}>
                  <Text style={s.fieldLabel}>ORGANIZATION LOGO</Text>
                  <View style={s.logoRow}>
                    {organizationLogo ? (
                      <Image source={{ uri: organizationLogo }} style={s.logoPreview} />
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
                            {organizationLogo ? 'Change Logo' : 'Upload Logo'}
                          </Text>
                        </TouchableOpacity>
                        {organizationLogo ? (
                          <TouchableOpacity
                            style={s.removeLogoBtn}
                            onPress={() => setOrganizationLogo('')}
                            activeOpacity={0.8}
                          >
                            <Trash2 size={14} color={C.coralText} />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                      <Text style={s.helperText}>
                        Brand mark or organization logo for this project (optional).
                      </Text>
                    </View>
                  </View>
                </View>

                <FormField
                  label="ORGANIZATION NAME"
                  placeholder="e.g. Lumina Health"
                  value={organizationName}
                  onChangeText={setOrganizationName}
                  icon={<Building2 size={15} color={C.textSub} />}
                  autoCapitalize="words"
                />

                <View style={s.sectionBlock}>
                  <Text style={s.fieldLabel}>ORGANIZATION TYPE</Text>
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
                  label="PROJECT TITLE *"
                  placeholder="e.g. E-Commerce Mobile App / Q4 Social Media"
                  value={projectTitle}
                  onChangeText={setProjectTitle}
                />

                <FormField
                  label="PROJECT DESCRIPTION"
                  placeholder="Scope, deliverables, or key milestones..."
                  value={projectDescription}
                  onChangeText={setProjectDescription}
                  multiline
                  numberOfLines={3}
                  inputStyle={{ minHeight: 80, textAlignVertical: 'top' }}
                />

                <FormField
                  label="TIMELINE *"
                  placeholder="e.g. 6 Weeks or Dec 2026 - Jan 2027"
                  value={timeline}
                  onChangeText={setTimeline}
                />

                <View style={s.sectionBlock}>
                  <Text style={s.fieldLabel}>SERVICE *</Text>
                  <View style={s.segmentRow}>
                    {PROJECT_SERVICES.map((svc) => {
                      const active = service === svc;
                      return (
                        <TouchableOpacity
                          key={svc}
                          style={[s.segmentBtn, active && s.segmentBtnActive]}
                          onPress={() => setService(svc)}
                          activeOpacity={0.8}
                        >
                          <Text style={[s.segmentText, active && s.segmentTextActive]}>{svc}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <FormField
                  label="PROJECT AMOUNT (₹) *"
                  placeholder="e.g. 50000"
                  value={amount}
                  onChangeText={(val) => {
                    setAmount(val);
                    if (paymentStatus === 'Paid') setPaymentAmount(val);
                  }}
                  keyboardType="numeric"
                />

                <View style={s.sectionBlock}>
                  <Text style={s.fieldLabel}>ASSIGNED TO (STAFF / OWNER)</Text>
                  <TouchableOpacity
                    style={s.selectorBtn}
                    onPress={() => setAssigneeModalOpen(true)}
                    activeOpacity={0.8}
                  >
                    <View style={{ flex: 1 }}>
                      {selectedAssignee ? (
                        <View style={{ gap: 2 }}>
                          <Text style={s.selectedOrg}>{selectedAssignee.name}</Text>
                          <Text style={s.selectedSub}>
                            @{selectedAssignee.username} • {selectedAssignee.role} •{' '}
                            {selectedAssignee.salaryType === 'project_based'
                              ? 'Project Based Salary'
                              : 'Fixed Salary'}
                          </Text>
                        </View>
                      ) : (
                        <Text style={s.placeholderText}>Assign a team member (optional)...</Text>
                      )}
                    </View>
                    <ChevronDown size={18} color={C.textSub} />
                  </TouchableOpacity>
                </View>

                {selectedAssignee?.salaryType === 'project_based' && (
                  <FormField
                    label="STAFF PAYOUT AMOUNT (₹)"
                    placeholder="e.g. 12000"
                    value={staffAmount}
                    onChangeText={setStaffAmount}
                    keyboardType="numeric"
                  />
                )}

                <View style={s.sectionBlock}>
                  <Text style={s.fieldLabel}>PROJECT STATUS</Text>
                  <View style={s.segmentRow}>
                    {PROJECT_STATUSES.map((st) => {
                      const active = status === st;
                      return (
                        <TouchableOpacity
                          key={st}
                          style={[s.segmentBtn, active && s.segmentBtnActive]}
                          onPress={() => setStatus(st)}
                          activeOpacity={0.8}
                        >
                          <Text style={[s.segmentText, active && s.segmentTextActive]}>{st}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={s.sectionBlock}>
                  <Text style={s.fieldLabel}>PAYMENT STATUS</Text>
                  <View style={s.segmentRow}>
                    {PAYMENT_STATUSES.map((ps) => {
                      const active = paymentStatus === ps;
                      return (
                        <TouchableOpacity
                          key={ps}
                          style={[s.segmentBtn, active && s.segmentBtnActive]}
                          onPress={() => handlePaymentStatusChange(ps)}
                          activeOpacity={0.8}
                        >
                          <Text style={[s.segmentText, active && s.segmentTextActive]}>{ps}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {isPaymentAmountActive && (
                  <FormField
                    label="AMOUNT PAID (₹) *"
                    placeholder="e.g. 25000"
                    value={paymentAmount}
                    onChangeText={setPaymentAmount}
                    keyboardType="numeric"
                  />
                )}

                <View style={s.stepFooterRow}>
                  <TouchableOpacity
                    style={s.backStepBtn}
                    onPress={() => setStep(1)}
                    disabled={submitting}
                    activeOpacity={0.8}
                  >
                    <ArrowLeft size={16} color={C.text} />
                    <Text style={s.backStepText}>Back</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[s.submitBtn, { flex: 1, marginTop: 0 }, submitting && { opacity: 0.7 }]}
                    onPress={() => handleSave(false)}
                    disabled={submitting}
                    activeOpacity={0.85}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={s.submitText}>Complete Onboarding</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Assignee Picker Modal */}
      <Modal
        visible={assigneeModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setAssigneeModalOpen(false)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Assign Team Member</Text>
              <TouchableOpacity onPress={() => setAssigneeModalOpen(false)} hitSlop={10}>
                <X size={20} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <View style={s.modalSearchWrap}>
              <Search size={15} color={C.textMuted} />
              <TextInput
                style={s.modalSearchInput}
                placeholder="Search by name, username, role..."
                placeholderTextColor={C.textMuted}
                value={assigneeSearch}
                onChangeText={setAssigneeSearch}
              />
              {assigneeSearch ? (
                <TouchableOpacity onPress={() => setAssigneeSearch('')} hitSlop={8}>
                  <X size={15} color={C.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            <FlatList
              data={filteredAssignees}
              keyExtractor={(item) => item._id}
              contentContainerStyle={{ paddingBottom: 16 }}
              ListHeaderComponent={
                selectedAssignee ? (
                  <TouchableOpacity
                    style={[s.clientOption, { borderColor: C.coralBorder || C.border }]}
                    onPress={() => {
                      setSelectedAssignee(null);
                      setStaffAmount('');
                      setAssigneeModalOpen(false);
                    }}
                  >
                    <Text style={{ fontFamily: 'Outfit-Medium', fontSize: 13, color: C.coralText }}>
                      Clear Assignment
                    </Text>
                  </TouchableOpacity>
                ) : null
              }
              ListEmptyComponent={
                <Text style={s.emptyClients}>No matching team members found.</Text>
              }
              renderItem={({ item }) => {
                const isSelected = selectedAssignee?._id === item._id;
                return (
                  <TouchableOpacity
                    style={[s.clientOption, isSelected && s.clientOptionActive]}
                    onPress={() => {
                      setSelectedAssignee(item);
                      setAssigneeModalOpen(false);
                      setAssigneeSearch('');
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={s.clientOptTop}>
                        <User size={13} color={C.caramelText} />
                        <Text style={s.clientOptOrg}>{item.name}</Text>
                      </View>
                      <View style={s.clientOptMeta}>
                        <Text style={s.clientOptSub}>@{item.username}</Text>
                        <Text style={s.clientOptSub}>•</Text>
                        <Text style={[s.clientOptSub, { textTransform: 'capitalize' }]}>
                          {item.role}
                        </Text>
                      </View>
                    </View>
                    {isSelected && <Check size={18} color={C.caramel} strokeWidth={2.5} />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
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
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    gap: 10,
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  stepPillActive: {
    backgroundColor: C.caramelBg,
    borderColor: C.caramel,
  },
  stepPillDone: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  stepNum: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumActive: { backgroundColor: C.caramel },
  stepNumDone: { backgroundColor: '#16A34A' },
  stepNumText: { fontFamily: 'Outfit-Bold', fontSize: 10.5, color: C.textSub },
  stepNumTextActive: { color: '#FFFFFF' },
  stepLabel: { fontFamily: 'Outfit-Medium', fontSize: 12, color: C.textSub },
  stepLabelActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  stepLine: { width: 22, height: 2, backgroundColor: C.border, borderRadius: 2 },
  stepLineActive: { backgroundColor: C.caramel },
  skipBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
  },
  skipBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 13.5, color: C.caramelText },
  clientSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.caramelBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    padding: 13,
    gap: 10,
  },
  clientSummaryLabel: { fontFamily: 'Outfit-Bold', fontSize: 10, color: C.caramelText, letterSpacing: 0.6 },
  clientSummaryName: { fontFamily: 'Outfit-Bold', fontSize: 15, color: C.text, marginTop: 1 },
  clientSummarySub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub, marginTop: 1 },
  editStepBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  editStepBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
  segmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segmentBtn: {
    flex: 1,
    minWidth: 90,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  segmentText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub },
  segmentTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  selectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  selectedOrg: { fontFamily: 'Outfit-Bold', fontSize: 14.5, color: C.text },
  selectedSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  placeholderText: { fontFamily: 'Outfit-Regular', fontSize: 14, color: C.textMuted },
  stepFooterRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  backStepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  backStepText: { fontFamily: 'Outfit-SemiBold', fontSize: 14, color: C.text },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: C.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '78%',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontFamily: 'Outfit-Bold', fontSize: 17, color: C.text },
  modalSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  modalSearchInput: {
    flex: 1,
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.text,
    paddingVertical: 0,
  },
  emptyClients: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    textAlign: 'center',
    paddingVertical: 24,
  },
  clientOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 8,
    backgroundColor: C.bg,
  },
  clientOptionActive: { borderColor: C.caramel, backgroundColor: C.caramelBg },
  clientOptTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  clientOptOrg: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.text },
  clientOptMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  clientOptSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
});
