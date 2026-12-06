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
  Switch,
  StyleSheet,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ChevronDown,
  Search,
  FolderKanban,
  Building2,
  X,
  Check,
  Lock,
  Calendar,
} from 'lucide-react-native';

import { C, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import FormField from '@/components/ui/FormField';
import DatePickerField from '@/components/ui/DatePickerField';
import { toast } from '@/components/ui/ToastProvider';

const TIMELINE_PERIODS = ['One-Time', 'Monthly', 'Quarterly', 'Half-Yearly', 'Yearly', 'Custom'];

function computeTimelineEnd(startIso, period) {
  if (!startIso || period === 'One-Time' || period === 'Custom') return '';
  const parts = String(startIso).trim().split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return '';
  if (period === 'Monthly') dt.setMonth(dt.getMonth() + 1);
  else if (period === 'Quarterly') dt.setMonth(dt.getMonth() + 3);
  else if (period === 'Half-Yearly') dt.setMonth(dt.getMonth() + 6);
  else if (period === 'Yearly') dt.setFullYear(dt.getFullYear() + 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function formatShortDmy(iso) {
  if (!iso) return '—';
  const parts = String(iso).trim().split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return `${String(parts[2]).padStart(2, '0')}-${String(parts[1]).padStart(2, '0')}-${parts[0]}`;
}

export default function BillFormPage() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');

  const [billNumber, setBillNumber] = useState('');
  const [billSubject, setBillSubject] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [inhousePrice, setInhousePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [timelinePeriod, setTimelinePeriod] = useState('One-Time');
  const [timelineStart, setTimelineStart] = useState(getTodayIso());
  const [timelineEnd, setTimelineEnd] = useState('');
  const [billedViaInvoice, setBilledViaInvoice] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [projectsRes, secondRes] = await Promise.all([
          authFetch(ENDPOINTS.GET_PROJECTS),
          id
            ? authFetch(ENDPOINTS.GET_BILLS)
            : authFetch(ENDPOINTS.NEXT_BILL_NUMBER),
        ]);

        let loadedProjects = [];
        if (projectsRes.ok) {
          const pJson = await projectsRes.json();
          if (pJson.success && Array.isArray(pJson.data)) {
            loadedProjects = pJson.data;
            if (active) setProjects(loadedProjects);
          }
        }

        if (id && secondRes.ok) {
          const bJson = await secondRes.json();
          if (active && bJson.success && Array.isArray(bJson.data)) {
            const found = bJson.data.find((b) => b._id === String(id));
            if (found) {
              setBillNumber(found.billNumber || '');
              setBillSubject(found.billSubject || '');
              setVendorName(found.vendorName || '');
              setBillAmount(
                found.billAmount !== undefined ? String(found.billAmount) : ''
              );
              setInhousePrice(
                found.inhousePrice !== undefined ? String(found.inhousePrice) : ''
              );
              setSellingPrice(
                found.sellingPrice !== undefined ? String(found.sellingPrice) : ''
              );
              const period = found.timelinePeriod || 'One-Time';
              setTimelinePeriod(period);
              setTimelineStart(
                found.timelineStart
                  ? new Date(found.timelineStart).toISOString().split('T')[0]
                  : getTodayIso()
              );
              setTimelineEnd(
                found.timelineEnd
                  ? new Date(found.timelineEnd).toISOString().split('T')[0]
                  : ''
              );
              setBilledViaInvoice(found.billedViaInvoice !== false);

              const matchedProject =
                loadedProjects.find((p) => p._id === String(found.projectId)) || {
                  _id: found.projectId,
                  projectTitle: found.projectDetails?.projectTitle || '',
                  service: found.projectDetails?.service || '',
                  clientDetails: {
                    organizationName: found.projectDetails?.clientOrganization || '',
                  },
                };
              setSelectedProject(matchedProject);
            }
          }
        } else if (!id && secondRes.ok) {
          const nJson = await secondRes.json();
          if (active && nJson.success && nJson.data?.billNumber) {
            setBillNumber(nJson.data.billNumber);
          }
        }
      } catch {
        toast.error('Load Error', 'Unable to load bill details.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        (p.projectTitle || '').toLowerCase().includes(q) ||
        (p.clientDetails?.organizationName || '').toLowerCase().includes(q) ||
        (p.service || '').toLowerCase().includes(q)
    );
  }, [projects, projectSearch]);

  const margin = useMemo(() => {
    const inh = Number(inhousePrice);
    const sell = Number(sellingPrice);
    if (!Number.isFinite(inh) || !Number.isFinite(sell)) return null;
    if (!inhousePrice.trim() && !sellingPrice.trim()) return null;
    return sell - inh;
  }, [inhousePrice, sellingPrice]);

  const handleSave = async () => {
    if (!billSubject.trim()) {
      Alert.alert('Subject Required', 'Please enter the bill subject.');
      return;
    }
    if (!vendorName.trim()) {
      Alert.alert('Vendor Required', 'Please enter the vendor name.');
      return;
    }
    if (!selectedProject?._id) {
      Alert.alert('Project Required', 'Please select a project.');
      return;
    }

    const numBillAmt = Number(billAmount);
    const numInhouse = Number(inhousePrice);
    const numSelling = Number(sellingPrice);

    if (!billAmount.trim() || !Number.isFinite(numBillAmt) || numBillAmt < 0) {
      Alert.alert('Bill Amount Required', 'Please enter a valid bill amount.');
      return;
    }
    if (!inhousePrice.trim() || !Number.isFinite(numInhouse) || numInhouse < 0) {
      Alert.alert('Inhouse Price Required', 'Please enter a valid inhouse price.');
      return;
    }
    if (!sellingPrice.trim() || !Number.isFinite(numSelling) || numSelling < 0) {
      Alert.alert('Selling Price Required', 'Please enter a valid selling price.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        billNumber: billNumber.trim(),
        billAmount: numBillAmt,
        billSubject: billSubject.trim(),
        vendorName: vendorName.trim(),
        projectId: selectedProject._id,
        inhousePrice: numInhouse,
        sellingPrice: numSelling,
        timelinePeriod,
        timelineStart: timelinePeriod === 'One-Time' ? null : timelineStart.trim() || null,
        timelineEnd: timelinePeriod === 'One-Time' ? null : timelineEnd.trim() || null,
        billedViaInvoice,
      };

      const res = await authFetch(
        isEdit ? ENDPOINTS.UPDATE_BILL(id) : ENDPOINTS.CREATE_BILL,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not save bill');
      }

      toast.success(
        isEdit ? 'Updated' : 'Created',
        isEdit ? 'Bill updated successfully.' : 'Bill created successfully.'
      );
      router.back();
    } catch (err) {
      toast.error('Save Failed', err.message || 'Unable to save bill.');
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
          <Text style={s.headerTitle}>{isEdit ? 'Edit Vendor Bill' : 'New Vendor Bill'}</Text>
          <Text style={s.headerSub}>Third-party vendor service linked to project</Text>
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
            {/* Auto-generated Bill Number */}
            <View style={s.sectionBlock}>
              <View style={s.labelRow}>
                <Text style={s.fieldLabel}>BILL NO</Text>
                <View style={s.autoBadge}>
                  <Lock size={10} color={C.caramelText} />
                  <Text style={s.autoBadgeText}>Auto-generated</Text>
                </View>
              </View>
              <View style={s.readOnlyField}>
                <Text style={s.readOnlyText}>{billNumber || 'BILL-001'}</Text>
              </View>
            </View>

            <FormField
              label="BILL SUBJECT *"
              placeholder="e.g. Cloud Server Hosting / Video Editing Freelancer"
              value={billSubject}
              onChangeText={setBillSubject}
            />

            <FormField
              label="VENDOR NAME *"
              placeholder="e.g. AWS / Studio X / Third-party Agency"
              value={vendorName}
              onChangeText={setVendorName}
            />

            {/* Project Searchable Dropdown */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>PROJECT *</Text>
              <TouchableOpacity
                style={s.selectorBtn}
                onPress={() => setProjectModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  {selectedProject ? (
                    <View style={{ gap: 2 }}>
                      <Text style={s.selectedTitle}>{selectedProject.projectTitle}</Text>
                      <Text style={s.selectedSub}>
                        {selectedProject.clientDetails?.organizationName || 'Client'}
                        {selectedProject.service ? ` • ${selectedProject.service}` : ''}
                      </Text>
                    </View>
                  ) : (
                    <Text style={s.placeholderText}>Select an existing project...</Text>
                  )}
                </View>
                <ChevronDown size={18} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <FormField
              label="BILL AMOUNT (₹) *"
              placeholder="e.g. 12000"
              value={billAmount}
              onChangeText={setBillAmount}
              keyboardType="numeric"
            />

            <FormField
              label="INHOUSE PRICE (₹) *"
              placeholder="e.g. 15000"
              value={inhousePrice}
              onChangeText={setInhousePrice}
              keyboardType="numeric"
            />

            <FormField
              label="SELLING PRICE (₹) *"
              placeholder="e.g. 22000"
              value={sellingPrice}
              onChangeText={setSellingPrice}
              keyboardType="numeric"
            />

            {margin !== null && (
              <View
                style={[
                  s.marginBanner,
                  { backgroundColor: margin >= 0 ? '#DCFCE7' : '#FEE2E2' },
                ]}
              >
                <Text
                  style={[
                    s.marginBannerText,
                    { color: margin >= 0 ? '#15803D' : '#B91C1C' },
                  ]}
                >
                  Net Margin (Selling − Inhouse): {margin >= 0 ? '+' : ''}₹
                  {margin.toLocaleString('en-IN')}
                </Text>
              </View>
            )}

            {/* Service Timeline */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>SERVICE TIMELINE</Text>
              <View style={s.chipsWrap}>
                {TIMELINE_PERIODS.map((period) => {
                  const active = timelinePeriod === period;
                  return (
                    <TouchableOpacity
                      key={period}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => {
                        setTimelinePeriod(period);
                        if (period === 'One-Time') {
                          setTimelineEnd('');
                        } else if (period !== 'Custom') {
                          const start = timelineStart || getTodayIso();
                          setTimelineStart(start);
                          setTimelineEnd(computeTimelineEnd(start, period));
                        }
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.chipText, active && s.chipTextActive]}>{period}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {timelinePeriod !== 'One-Time' && (
              <View style={s.timelineBox}>
                <View style={s.dateRow}>
                  <View style={{ flex: 1 }}>
                    <DatePickerField
                      label="START DATE"
                      value={timelineStart}
                      onChange={(val) => {
                        setTimelineStart(val);
                        if (timelinePeriod !== 'Custom') {
                          const autoEnd = computeTimelineEnd(val, timelinePeriod);
                          if (autoEnd) setTimelineEnd(autoEnd);
                        }
                      }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <DatePickerField
                      label="END DATE"
                      value={timelineEnd || timelineStart}
                      onChange={setTimelineEnd}
                    />
                  </View>
                </View>
                {timelineStart && timelineEnd ? (
                  <View style={s.timelinePreview}>
                    <Calendar size={13} color={C.caramelText} />
                    <Text style={s.timelinePreviewText}>
                      {timelinePeriod}: {formatShortDmy(timelineStart)} →{' '}
                      {formatShortDmy(timelineEnd)}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}

            {/* Option 1: Billed via Invoice/Receipt Toggle */}
            <View style={s.toggleCard}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={s.toggleTitle}>Billed via Invoice / Receipt?</Text>
                <Text style={s.toggleSub}>
                  {billedViaInvoice
                    ? `ON: Deducts ₹${Number(inhousePrice || 0).toLocaleString('en-IN')} vendor cost from collected receipt revenue.`
                    : `OFF: Does not deduct vendor cost from revenue (no income added from bills).`}
                </Text>
              </View>
              <Switch
                value={billedViaInvoice}
                onValueChange={setBilledViaInvoice}
                trackColor={{ false: C.border, true: C.caramel }}
                thumbColor="#FFFFFF"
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
                  {isEdit ? 'Update Bill' : 'Create Bill'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Searchable Project Picker Modal */}
      <Modal
        visible={projectModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setProjectModalOpen(false)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Project</Text>
              <TouchableOpacity onPress={() => setProjectModalOpen(false)} hitSlop={10}>
                <X size={20} color={C.text} />
              </TouchableOpacity>
            </View>

            <View style={s.modalSearchWrap}>
              <Search size={15} color={C.textMuted} />
              <TextInput
                style={s.modalSearchInput}
                placeholder="Search project title, client or service..."
                placeholderTextColor={C.textMuted}
                value={projectSearch}
                onChangeText={setProjectSearch}
              />
            </View>

            <FlatList
              data={filteredProjects}
              keyExtractor={(item) => item._id}
              contentContainerStyle={{ paddingBottom: 16 }}
              ListEmptyComponent={
                <Text style={s.emptyProjects}>No matching projects found.</Text>
              }
              renderItem={({ item }) => {
                const isSelected = selectedProject?._id === item._id;
                return (
                  <TouchableOpacity
                    style={[s.projectOption, isSelected && s.projectOptionActive]}
                    onPress={() => {
                      setSelectedProject(item);
                      setProjectModalOpen(false);
                      setProjectSearch('');
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={s.projectOptTop}>
                        <FolderKanban size={13} color={C.caramelText} />
                        <Text style={s.projectOptTitle}>{item.projectTitle}</Text>
                      </View>
                      <View style={s.projectOptMeta}>
                        <Building2 size={11} color={C.textSub} />
                        <Text style={s.projectOptSub}>
                          {item.clientDetails?.organizationName || 'Client'}
                        </Text>
                        {item.service ? (
                          <Text style={s.projectOptSub}>• {item.service}</Text>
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
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  readOnlyText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 14.5,
    color: C.caramelText,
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
  selectedTitle: { fontFamily: 'Outfit-Bold', fontSize: 14.5, color: C.text },
  selectedSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  placeholderText: { fontFamily: 'Outfit-Regular', fontSize: 14, color: C.textMuted },
  marginBanner: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  marginBannerText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 13,
    textAlign: 'center',
  },
  submitBtn: {
    backgroundColor: C.caramel,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { fontFamily: 'Outfit-Bold', fontSize: 15, color: '#FFFFFF' },

  // Project Modal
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
  emptyProjects: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    textAlign: 'center',
    paddingVertical: 24,
  },
  projectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 8,
    backgroundColor: C.bg,
  },
  projectOptionActive: {
    borderColor: C.caramel,
    backgroundColor: C.caramelBg,
  },
  projectOptTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  projectOptTitle: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.text },
  projectOptMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  projectOptSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  chipText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub },
  chipTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  timelineBox: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    marginBottom: 14,
  },
  dateRow: { flexDirection: 'row', gap: 10 },
  timelinePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.caramelBg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
  },
  timelinePreviewText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12,
    color: C.caramelText,
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginBottom: 14,
  },
  toggleTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 14, color: C.text, marginBottom: 3 },
  toggleSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub, lineHeight: 17 },
});
