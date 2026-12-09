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
  IndianRupee,
} from 'lucide-react-native';

import { C, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { invalidateCache } from '@/utils/cache';
import FormField from '@/components/ui/FormField';
import DatePickerField from '@/components/ui/DatePickerField';
import { toast } from '@/components/ui/ToastProvider';

const CATEGORIES = [
  'Staff Payout',
  'Rent',
  'Vendor / Software',
  'Marketing / Ads',
  'Other',
];

export default function ProjectCostFormPage() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Staff Payout');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [notes, setNotes] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [projectsRes, costsRes] = await Promise.all([
          authFetch(ENDPOINTS.GET_PROJECTS),
          id ? authFetch(ENDPOINTS.GET_PROJECT_COSTS) : Promise.resolve(null),
        ]);

        let loadedProjects = [];
        if (projectsRes.ok) {
          const pJson = await projectsRes.json();
          if (pJson.success && Array.isArray(pJson.data)) {
            loadedProjects = pJson.data;
            if (active) setProjects(loadedProjects);
          }
        }

        if (id && costsRes && costsRes.ok) {
          const cJson = await costsRes.json();
          if (active && cJson.success && Array.isArray(cJson.data)) {
            const found = cJson.data.find((c) => c._id === String(id));
            if (found) {
              setTitle(found.title || '');
              setCategory(found.category || 'Other');
              setAmount(found.amount !== undefined ? String(found.amount) : '');
              setDate(
                found.date
                  ? new Date(found.date).toISOString().split('T')[0]
                  : getTodayIso()
              );
              setNotes(found.notes || '');
              const matched =
                loadedProjects.find((p) => p._id === String(found.projectId)) || {
                  _id: found.projectId,
                  projectTitle: found.projectDetails?.projectTitle || 'Project',
                  organizationName: found.projectDetails?.organizationName || '',
                };
              setSelectedProject(matched);
            }
          }
        }
      } catch {
        toast.error('Load Error', 'Unable to load expense details.');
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
        (p.organizationName || p.clientDetails?.organizationName || '')
          .toLowerCase()
          .includes(q) ||
        (p.service || '').toLowerCase().includes(q)
    );
  }, [projects, projectSearch]);

  const handleSave = async () => {
    if (!selectedProject?._id) {
      Alert.alert('Project Required', 'Please select a project.');
      return;
    }
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter an expense title.');
      return;
    }
    const numAmount = Number(amount);
    if (!amount.trim() || !Number.isFinite(numAmount) || numAmount < 0) {
      Alert.alert('Amount Required', 'Please enter a valid expense amount.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        projectId: selectedProject._id,
        title: title.trim(),
        category,
        amount: numAmount,
        date,
        notes: notes.trim(),
      };

      const res = await authFetch(
        isEdit ? ENDPOINTS.UPDATE_PROJECT_COST(id) : ENDPOINTS.CREATE_PROJECT_COST,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not save expense');
      }

      await invalidateCache('project_costs');
      toast.success(
        isEdit ? 'Updated' : 'Expense Added',
        isEdit ? 'Project expense updated.' : 'Project expense recorded.'
      );
      router.back();
    } catch (err) {
      toast.error('Save Failed', err.message || 'Unable to save expense.');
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
            {isEdit ? 'Edit Project Expense' : 'Add Project Expense'}
          </Text>
          <Text style={s.headerSub}>Link staff payout, rent, or other costs to a project</Text>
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
        >
          <ScrollView
            contentContainerStyle={s.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Project Picker */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>PROJECT *</Text>
              <TouchableOpacity
                style={s.selectorBtn}
                onPress={() => setProjectModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  {selectedProject ? (
                    <View>
                      <Text style={s.selectedTitle}>{selectedProject.projectTitle}</Text>
                      <Text style={s.selectedSub}>
                        {selectedProject.organizationName ||
                          selectedProject.clientDetails?.organizationName ||
                          'Client'}
                      </Text>
                    </View>
                  ) : (
                    <Text style={s.placeholderText}>Select a project...</Text>
                  )}
                </View>
                <ChevronDown size={18} color={C.textSub} />
              </TouchableOpacity>
            </View>

            {/* Category */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>EXPENSE CATEGORY</Text>
              <View style={s.chipsWrap}>
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => {
                        setCategory(cat);
                        if (!title.trim()) setTitle(cat);
                        if (
                          cat === 'Staff Payout' &&
                          !amount.trim() &&
                          selectedProject?.staffAmount > 0
                        ) {
                          setAmount(String(selectedProject.staffAmount));
                        }
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.chipText, active && s.chipTextActive]}>{cat}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <FormField
              label="EXPENSE TITLE *"
              placeholder="e.g. Developer Payout / Office Rent"
              value={title}
              onChangeText={setTitle}
            />

            <FormField
              label="AMOUNT (₹) *"
              placeholder="e.g. 5000"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              icon={<IndianRupee size={15} color={C.textSub} />}
            />

            <DatePickerField label="EXPENSE DATE" value={date} onChange={setDate} />

            <FormField
              label="NOTES (OPTIONAL)"
              placeholder="Additional details..."
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              inputStyle={{ minHeight: 72, textAlignVertical: 'top' }}
            />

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
                  {isEdit ? 'Update Expense' : 'Save Expense'}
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
                <X size={20} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <View style={s.modalSearchWrap}>
              <Search size={15} color={C.textMuted} />
              <TextInput
                style={s.modalSearchInput}
                placeholder="Search project or client..."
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
                const org =
                  item.organizationName || item.clientDetails?.organizationName || 'Client';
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
                        <Text style={s.projectOptSub}>{org}</Text>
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
    paddingVertical: 12,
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
  scrollContent: { padding: 18, gap: 14, paddingBottom: 40 },
  sectionBlock: { gap: 8 },
  fieldLabel: {
    fontFamily: 'Outfit-Bold',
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
  selectedTitle: { fontFamily: 'Outfit-Bold', fontSize: 14.5, color: C.text },
  selectedSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  placeholderText: { fontFamily: 'Outfit-Regular', fontSize: 14, color: C.textMuted },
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
  submitBtn: {
    backgroundColor: C.caramel,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: { fontFamily: 'Outfit-Bold', fontSize: 15, color: '#FFFFFF' },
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
  projectOptionActive: { borderColor: C.caramel, backgroundColor: C.caramelBg },
  projectOptTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  projectOptTitle: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.text },
  projectOptMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  projectOptSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
});
