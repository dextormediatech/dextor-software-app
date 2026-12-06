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
  ChevronDown,
  Search,
  Building2,
  User,
  Phone,
  Briefcase,
  X,
  Check,
  ImagePlus,
  Trash2,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import FormField from '@/components/ui/FormField';
import { toast } from '@/components/ui/ToastProvider';

const ORG_TYPES = ['Startup', 'Enterprise', 'E-Commerce', 'Healthcare', 'SaaS', 'Real Estate', 'Education'];
const PROJECT_SERVICES = ['Digital Marketing', 'Software Development'];
const PROJECT_STATUSES = ['On hold', 'In process', 'Completed'];
const PAYMENT_STATUSES = ['Unpaid', 'Partial', 'Paid'];

export default function ProjectFormPage() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState('');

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
    let active = true;
    (async () => {
      try {
        const [clientsRes, assigneesRes, projectsRes] = await Promise.all([
          authFetch(ENDPOINTS.GET_CLIENTS),
          authFetch(ENDPOINTS.GET_ASSIGNEES),
          id ? authFetch(ENDPOINTS.GET_PROJECTS) : Promise.resolve(null),
        ]);

        let loadedClients = [];
        if (clientsRes.ok) {
          const clientsJson = await clientsRes.json();
          if (clientsJson.success && Array.isArray(clientsJson.data)) {
            loadedClients = clientsJson.data;
            if (active) setClients(loadedClients);
          }
        }

        let loadedAssignees = [];
        if (assigneesRes && assigneesRes.ok) {
          const assigneesJson = await assigneesRes.json();
          if (assigneesJson.success && Array.isArray(assigneesJson.data)) {
            loadedAssignees = assigneesJson.data;
            if (active) setAssignees(loadedAssignees);
          }
        }

        if (id && projectsRes && projectsRes.ok) {
          const projectsJson = await projectsRes.json();
          if (active && projectsJson.success && Array.isArray(projectsJson.data)) {
            const found = projectsJson.data.find((p) => p._id === String(id));
            if (found) {
              const matchedClient =
                loadedClients.find((c) => c._id === String(found.clientId)) || {
                  _id: found.clientId,
                  organizationName: found.clientDetails?.organizationName || '',
                  clientName: found.clientDetails?.clientName || '',
                  clientPhone: found.clientDetails?.clientPhone || '',
                  clientEmail: found.clientDetails?.clientEmail || '',
                  clientService: found.service || '',
                };
              setSelectedClient(matchedClient);
              setOrganizationName(
                found.organizationName || found.clientDetails?.organizationName || ''
              );
              setOrganizationType(found.organizationType || 'Startup');
              setOrganizationLogo(found.organizationLogo || '');
              if (found.assignedTo) {
                const matchedUser =
                  loadedAssignees.find((u) => u._id === String(found.assignedTo)) || {
                    _id: found.assignedTo,
                    name: found.assignedUserDetails?.name || 'Assigned Member',
                    username: found.assignedUserDetails?.username || '',
                    role: found.assignedUserDetails?.role || 'staff',
                    salaryType: found.assignedUserDetails?.salaryType || 'fixed',
                  };
                setSelectedAssignee(matchedUser);
              }
              setStaffAmount(
                found.staffAmount !== undefined && found.staffAmount !== null
                  ? String(found.staffAmount)
                  : ''
              );
              setProjectTitle(found.projectTitle || '');
              setProjectDescription(found.projectDescription || '');
              setTimeline(found.timeline || '');
              setService(found.service || matchedClient.clientService || '');
              setAmount(found.amount !== undefined ? String(found.amount) : '');
              setStatus(found.status || 'In process');
              setPaymentStatus(found.paymentStatus || 'Unpaid');
              setPaymentAmount(
                found.paymentStatus !== 'Unpaid' && found.paymentAmount !== undefined
                  ? String(found.paymentAmount)
                  : ''
              );
            }
          }
        }
      } catch {
        toast.error('Load Error', 'Could not load project details.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        (c.organizationName || '').toLowerCase().includes(q) ||
        (c.clientName || '').toLowerCase().includes(q) ||
        (c.clientPhone || '').toLowerCase().includes(q) ||
        (c.clientService || '').toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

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

  const handleSelectClient = (client) => {
    setSelectedClient(client);
    if (!organizationName && client.organizationName) {
      setOrganizationName(client.organizationName);
    }
    if (client.clientService && PROJECT_SERVICES.includes(client.clientService)) {
      setService(client.clientService);
    }
    setClientModalOpen(false);
    setClientSearch('');
  };

  const handlePaymentStatusChange = (nextStatus) => {
    setPaymentStatus(nextStatus);
    if (nextStatus === 'Unpaid') {
      setPaymentAmount('');
    } else if (nextStatus === 'Paid') {
      if (amount.trim()) {
        setPaymentAmount(amount.trim());
      }
    }
  };

  const isPaymentAmountActive = paymentStatus === 'Partial' || paymentStatus === 'Paid';

  const handleSave = async () => {
    if (!selectedClient?._id) {
      Alert.alert('Client Required', 'Please select a client for this project.');
      return;
    }
    if (!projectTitle.trim()) {
      Alert.alert('Title Required', 'Please enter the project title.');
      return;
    }
    if (!timeline.trim()) {
      Alert.alert('Timeline Required', 'Please enter the project timeline.');
      return;
    }

    const numericAmount = Number(amount);
    if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount < 0) {
      Alert.alert('Amount Required', 'Please enter a valid project amount.');
      return;
    }

    let numericPaymentAmount = 0;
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

    try {
      setSubmitting(true);
      const payload = {
        clientId: selectedClient._id,
        organizationName: organizationName.trim(),
        organizationType: organizationType.trim(),
        organizationLogo: organizationLogo || (isEdit ? '' : undefined),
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

      const res = await authFetch(
        isEdit ? ENDPOINTS.UPDATE_PROJECT(id) : ENDPOINTS.CREATE_PROJECT,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not save project');
      }

      toast.success(
        isEdit ? 'Updated' : 'Created',
        isEdit ? 'Project updated successfully.' : 'Project added successfully.'
      );
      router.back();
    } catch (err) {
      toast.error('Save Failed', err.message || 'Unable to save project.');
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
          <Text style={s.headerTitle}>{isEdit ? 'Edit Project' : 'New Project'}</Text>
          <Text style={s.headerSub}>Link a client &amp; track project delivery and payments</Text>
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
            {/* Client Details Selector */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>CLIENT DETAILS *</Text>
              <TouchableOpacity
                style={s.selectorBtn}
                onPress={() => setClientModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  {selectedClient ? (
                    <View style={s.selectedClientWrap}>
                      <Text style={s.selectedOrg}>{selectedClient.clientName}</Text>
                      <Text style={s.selectedSub}>
                        {selectedClient.clientPhone}
                        {selectedClient.clientEmail ? ` • ${selectedClient.clientEmail}` : ''}
                      </Text>
                    </View>
                  ) : (
                    <Text style={s.placeholderText}>Select an added client...</Text>
                  )}
                </View>
                <ChevronDown size={18} color={C.textSub} />
              </TouchableOpacity>
            </View>

            {selectedClient && (
              <>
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
              </>
            )}

            <FormField
              label="PROJECT TITLE *"
              placeholder="e.g. E-Commerce Mobile App / Q4 Social Media Campaign"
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

            {/* Service Selector */}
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
                if (paymentStatus === 'Paid') {
                  setPaymentAmount(val);
                }
              }}
              keyboardType="numeric"
            />

            {/* Assign Staff / Owner */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>ASSIGNED TO (STAFF / OWNER)</Text>
              <TouchableOpacity
                style={s.selectorBtn}
                onPress={() => setAssigneeModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  {selectedAssignee ? (
                    <View style={s.selectedClientWrap}>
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

            {/* Project Status */}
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

            {/* Payment Status */}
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

            {/* Payment Amount (Only active when Partial or Paid) */}
            <View style={s.sectionBlock}>
              <View style={s.labelRow}>
                <Text style={s.fieldLabel}>PAYMENT AMOUNT (₹)</Text>
                {!isPaymentAmountActive && (
                  <Text style={s.disabledHint}>Enabled for Partial or Paid</Text>
                )}
              </View>
              <TextInput
                style={[
                  s.amountInput,
                  !isPaymentAmountActive && s.amountInputDisabled,
                ]}
                placeholder={
                  isPaymentAmountActive
                    ? 'Enter received payment amount'
                    : 'Disabled while Unpaid'
                }
                placeholderTextColor={C.textMuted}
                value={isPaymentAmountActive ? paymentAmount : ''}
                onChangeText={setPaymentAmount}
                keyboardType="numeric"
                editable={isPaymentAmountActive}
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
                  {isEdit ? 'Update Project' : 'Create Project'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Searchable Client Picker Modal */}
      <Modal
        visible={clientModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setClientModalOpen(false)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Client</Text>
              <TouchableOpacity onPress={() => setClientModalOpen(false)} hitSlop={10}>
                <X size={20} color={C.text} />
              </TouchableOpacity>
            </View>

            <View style={s.modalSearchWrap}>
              <Search size={15} color={C.textMuted} />
              <TextInput
                style={s.modalSearchInput}
                placeholder="Search organization, name, phone or service..."
                placeholderTextColor={C.textMuted}
                value={clientSearch}
                onChangeText={setClientSearch}
              />
            </View>

            <FlatList
              data={filteredClients}
              keyExtractor={(item) => item._id}
              contentContainerStyle={{ paddingBottom: 16 }}
              ListEmptyComponent={
                <Text style={s.emptyClients}>No matching clients found.</Text>
              }
              renderItem={({ item }) => {
                const isSelected = selectedClient?._id === item._id;
                return (
                  <TouchableOpacity
                    style={[s.clientOption, isSelected && s.clientOptionActive]}
                    onPress={() => handleSelectClient(item)}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={s.clientOptTop}>
                        <User size={13} color={C.caramelText} />
                        <Text style={s.clientOptOrg}>{item.clientName}</Text>
                      </View>
                      <View style={s.clientOptMeta}>
                        <Phone size={11} color={C.textSub} />
                        <Text style={s.clientOptSub}>{item.clientPhone}</Text>
                        {item.clientEmail ? (
                          <>
                            <Text style={s.clientOptSub}>•</Text>
                            <Text style={s.clientOptSub} numberOfLines={1}>
                              {item.clientEmail}
                            </Text>
                          </>
                        ) : null}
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
              <TouchableOpacity
                onPress={() => setAssigneeModalOpen(false)}
                hitSlop={10}
              >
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
                        {item.designation ? (
                          <>
                            <Text style={s.clientOptSub}>•</Text>
                            <Text style={s.clientOptSub}>{item.designation}</Text>
                          </>
                        ) : null}
                      </View>
                      <View style={s.clientSvcPill}>
                        <Text style={s.clientSvcText}>
                          {item.salaryType === 'project_based'
                            ? 'Project Based Salary'
                            : 'Fixed Salary'}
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
  headerTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 18,
    color: C.text,
  },
  headerSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textSub,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 18,
    paddingBottom: 90,
    gap: 14,
  },
  sectionBlock: {
    gap: 7,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11.5,
    color: C.textSub,
    letterSpacing: 0.6,
  },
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
  selectedClientWrap: {
    gap: 2,
  },
  selectedOrg: {
    fontFamily: 'Outfit-Bold',
    fontSize: 14.5,
    color: C.text,
  },
  selectedSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textSub,
  },
  placeholderText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 14,
    color: C.textMuted,
  },
  autoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.caramelBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  autoBadgeText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10.5,
    color: C.caramelText,
  },
  readOnlyField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  readOnlyText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 14,
    color: C.text,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: C.text,
    borderColor: C.text,
  },
  segmentText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13,
    color: C.textSub,
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontFamily: 'Outfit-SemiBold',
  },
  disabledHint: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11,
    color: C.textMuted,
  },
  amountInput: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: 'Outfit-Medium',
    fontSize: 14.5,
    color: C.text,
  },
  amountInputDisabled: {
    backgroundColor: C.inputBg,
    color: C.textMuted,
    opacity: 0.65,
  },
  submitBtn: {
    backgroundColor: C.caramel,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  submitText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15,
    color: '#FFFFFF',
  },

  // Client Modal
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
  modalTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 17,
    color: C.text,
  },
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
  clientOptionActive: {
    borderColor: C.caramel,
    backgroundColor: C.caramelBg,
  },
  clientOptTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clientOptOrg: {
    fontFamily: 'Outfit-Bold',
    fontSize: 14,
    color: C.text,
  },
  clientOptMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clientOptSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textSub,
  },
  clientSvcPill: {
    alignSelf: 'flex-start',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
  },
  clientSvcText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.caramelText,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logoPreview: {
    width: 60,
    height: 60,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  logoPlaceholder: {
    width: 60,
    height: 60,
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder || C.caramel,
  },
  logoBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.caramelText },
  removeLogoBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: C.coralBg || C.dangerBg,
    borderWidth: 1,
    borderColor: C.coralBorder || C.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textMuted },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  chipText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub },
  chipTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
});
