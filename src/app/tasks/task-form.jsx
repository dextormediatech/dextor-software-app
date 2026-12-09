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
  FolderKanban,
  User,
  X,
  Check,
  Plus,
  ImagePlus,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { invalidateCache } from '@/utils/cache';
import FormField from '@/components/ui/FormField';
import { toast } from '@/components/ui/ToastProvider';

const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];
const MAX_MEDIA_BYTES = 5 * 1024 * 1024;

const getUriByteSize = (uri) => {
  if (!uri || typeof uri !== 'string') return 0;
  if (/^https?:\/\//i.test(uri)) return 0;
  const commaIdx = uri.indexOf(',');
  const b64 = commaIdx >= 0 ? uri.slice(commaIdx + 1) : uri;
  return Math.floor((b64.length * 3) / 4);
};

export default function TaskFormPage() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [teamMembers, setTeamMembers] = useState([]);
  const [selectedAssignees, setSelectedAssignees] = useState([]);
  const [assigneeModalOpen, setAssigneeModalOpen] = useState(false);
  const [assigneeSearch, setAssigneeSearch] = useState('');

  const [externalInput, setExternalInput] = useState('');
  const [externalAssignees, setExternalAssignees] = useState([]);

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeline, setTimeline] = useState('');
  const [mediaAssets, setMediaAssets] = useState([]);
  const [status, setStatus] = useState('Pending');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [assigneesRes, projectsRes, taskRes] = await Promise.all([
          authFetch(ENDPOINTS.GET_ASSIGNEES).catch(() => null),
          authFetch(ENDPOINTS.GET_PROJECTS).catch(() => null),
          id ? authFetch(ENDPOINTS.GET_TASK_BY_ID(String(id))).catch(() => null) : Promise.resolve(null),
        ]);

        let loadedUsers = [];
        if (assigneesRes?.ok) {
          const uJson = await assigneesRes.json();
          if (uJson.success && Array.isArray(uJson.data)) {
            loadedUsers = uJson.data;
            if (active) setTeamMembers(loadedUsers);
          }
        }

        let loadedProjects = [];
        if (projectsRes?.ok) {
          const pJson = await projectsRes.json();
          if (pJson.success && Array.isArray(pJson.data)) {
            loadedProjects = pJson.data;
            if (active) setProjects(loadedProjects);
          }
        }

        if (id && taskRes?.ok) {
          const tJson = await taskRes.json();
          if (active && tJson.success && tJson.data) {
            const t = tJson.data;
            setTitle(t.title || '');
            setDescription(t.description || '');
            setTimeline(t.timeline || '');
            setStatus(t.status || 'Pending');
            setExternalAssignees(Array.isArray(t.externalAssignees) ? t.externalAssignees : []);
            setMediaAssets(Array.isArray(t.mediaAssets) ? t.mediaAssets : []);

            const assigneeList = (t.assigneeDetails || []).map((ad) => {
              const found = loadedUsers.find((u) => u._id === String(ad._id));
              return found || ad;
            });
            setSelectedAssignees(assigneeList);

            if (t.projectId) {
              const foundProj =
                loadedProjects.find((p) => p._id === String(t.projectId)) || {
                  _id: t.projectId,
                  projectTitle: t.projectDetails?.projectTitle || 'Project',
                  organizationName: t.projectDetails?.organizationName || '',
                };
              setSelectedProject(foundProj);
            }
          }
        }
      } catch {
        toast.error('Load Error', 'Unable to load task form data.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  const filteredMembers = useMemo(() => {
    const q = assigneeSearch.trim().toLowerCase();
    if (!q) return teamMembers;
    return teamMembers.filter(
      (m) =>
        (m.name || '').toLowerCase().includes(q) ||
        (m.username || '').toLowerCase().includes(q) ||
        (m.role || '').toLowerCase().includes(q)
    );
  }, [teamMembers, assigneeSearch]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        (p.projectTitle || '').toLowerCase().includes(q) ||
        (p.organizationName || p.clientDetails?.organizationName || '')
          .toLowerCase()
          .includes(q)
    );
  }, [projects, projectSearch]);

  const toggleMember = (member) => {
    setSelectedAssignees((prev) => {
      const exists = prev.some((m) => String(m._id) === String(member._id));
      if (exists) {
        return prev.filter((m) => String(m._id) !== String(member._id));
      }
      return [...prev, member];
    });
  };

  const handleAddExternal = () => {
    const clean = externalInput.trim();
    if (!clean) return;
    if (!externalAssignees.includes(clean)) {
      setExternalAssignees((prev) => [...prev, clean]);
    }
    setExternalInput('');
  };

  const handlePickMedia = async () => {
    if (mediaAssets.length >= 5) {
      Alert.alert('Limit Reached', 'Maximum 5 media assets are allowed.');
      return;
    }
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Please allow photo library access.');
        return;
      }
      const remaining = 5 - mediaAssets.length;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && Array.isArray(result.assets)) {
        const currentBytes = mediaAssets.reduce((sum, u) => sum + getUriByteSize(u), 0);
        let runningBytes = currentBytes;
        const nextAssets = [];
        let skippedForSize = false;

        for (const asset of result.assets.slice(0, remaining)) {
          const dataUri = asset.base64
            ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
            : asset.uri || '';
          if (!dataUri) continue;
          const itemBytes = Number(asset.fileSize) || getUriByteSize(dataUri);
          if (runningBytes + itemBytes > MAX_MEDIA_BYTES) {
            skippedForSize = true;
            continue;
          }
          runningBytes += itemBytes;
          nextAssets.push(dataUri);
        }

        if (skippedForSize) {
          Alert.alert(
            '5 MB Limit',
            'Total media assets size cannot exceed 5 MB. Some files were skipped.'
          );
        }
        if (nextAssets.length > 0) {
          setMediaAssets((prev) => [...prev, ...nextAssets].slice(0, 5));
        }
      }
    } catch {
      toast.error('Picker Error', 'Could not select media.');
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter a task title.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: title.trim(),
        description: description.trim(),
        assignees: selectedAssignees.map((m) => m._id),
        externalAssignees,
        projectId: selectedProject?._id || null,
        mediaAssets: mediaAssets.slice(0, 5),
        timeline: timeline.trim(),
        status,
      };

      const res = await authFetch(
        isEdit ? ENDPOINTS.UPDATE_TASK(id) : ENDPOINTS.CREATE_TASK,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not save task');
      }

      await invalidateCache('tasks');
      toast.success(
        isEdit ? 'Updated' : 'Task Created',
        isEdit ? 'Task updated successfully.' : 'Task assigned successfully.'
      );
      router.back();
    } catch (err) {
      toast.error('Save Failed', err.message || 'Unable to save task.');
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
          <Text style={s.headerTitle}>{isEdit ? 'Edit Task' : 'New Task'}</Text>
          <Text style={s.headerSub}>Assign team members or freelancers</Text>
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
            <FormField
              label="TASK TITLE *"
              placeholder="e.g. Design landing page hero banner"
              value={title}
              onChangeText={setTitle}
            />

            <FormField
              label="DESCRIPTION"
              placeholder="Task instructions, links, or deliverables..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              inputStyle={{ minHeight: 80, textAlignVertical: 'top' }}
            />

            {/* Multiple Team Members */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>TEAM MEMBERS (MULTIPLE)</Text>
              <TouchableOpacity
                style={s.selectorBtn}
                onPress={() => setAssigneeModalOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={selectedAssignees.length ? s.selectedText : s.placeholderText}>
                  {selectedAssignees.length > 0
                    ? `${selectedAssignees.length} team ${
                        selectedAssignees.length === 1 ? 'member' : 'members'
                      } selected`
                    : 'Select team members (optional)...'}
                </Text>
                <ChevronDown size={18} color={C.textSub} />
              </TouchableOpacity>

              {selectedAssignees.length > 0 && (
                <View style={s.chipsWrap}>
                  {selectedAssignees.map((m) => (
                    <TouchableOpacity
                      key={m._id}
                      style={s.selectedChip}
                      onPress={() => toggleMember(m)}
                      activeOpacity={0.8}
                    >
                      <Text style={s.selectedChipText}>{m.name}</Text>
                      <X size={12} color={C.caramelText} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Manual Freelancer / External Names */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>FREELANCERS / MANUAL NAMES (OPTIONAL)</Text>
              <View style={s.manualRow}>
                <TextInput
                  style={s.manualInput}
                  placeholder="Enter freelancer name..."
                  placeholderTextColor={C.textMuted}
                  value={externalInput}
                  onChangeText={setExternalInput}
                  onSubmitEditing={handleAddExternal}
                />
                <TouchableOpacity
                  style={s.manualAddBtn}
                  onPress={handleAddExternal}
                  activeOpacity={0.85}
                >
                  <Plus size={15} color="#FFFFFF" />
                  <Text style={s.manualAddText}>Add</Text>
                </TouchableOpacity>
              </View>

              {externalAssignees.length > 0 && (
                <View style={s.chipsWrap}>
                  {externalAssignees.map((name) => (
                    <TouchableOpacity
                      key={name}
                      style={s.extChip}
                      onPress={() =>
                        setExternalAssignees((prev) => prev.filter((n) => n !== name))
                      }
                      activeOpacity={0.8}
                    >
                      <Text style={s.extChipText}>{name}</Text>
                      <X size={12} color="#1D4ED8" />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Optional Project */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>PROJECT (OPTIONAL)</Text>
              <TouchableOpacity
                style={s.selectorBtn}
                onPress={() => setProjectModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  {selectedProject ? (
                    <Text style={s.selectedText}>{selectedProject.projectTitle}</Text>
                  ) : (
                    <Text style={s.placeholderText}>Link a project (optional)...</Text>
                  )}
                </View>
                <ChevronDown size={18} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <FormField
              label="TIMELINE (OPTIONAL)"
              placeholder="e.g. 3 Days or 10-12-2026"
              value={timeline}
              onChangeText={setTimeline}
            />

            {/* Media Assets (Max 5, Optional) */}
            <View style={s.sectionBlock}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={s.fieldLabel}>MEDIA ASSETS (MAX 5 • 5MB TOTAL)</Text>
                <Text style={s.mediaCount}>{mediaAssets.length}/5</Text>
              </View>

              <View style={s.mediaGrid}>
                {mediaAssets.map((uri, idx) => (
                  <View key={`${idx}-${uri.slice(-12)}`} style={s.mediaThumbWrap}>
                    <Image source={{ uri }} style={s.mediaThumb} />
                    <TouchableOpacity
                      style={s.mediaRemoveBtn}
                      onPress={() =>
                        setMediaAssets((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <X size={11} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}

                {mediaAssets.length < 5 && (
                  <TouchableOpacity
                    style={s.mediaAddBox}
                    onPress={handlePickMedia}
                    activeOpacity={0.8}
                  >
                    <ImagePlus size={20} color={C.caramelText} />
                    <Text style={s.mediaAddText}>Add</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Status */}
            <View style={s.sectionBlock}>
              <Text style={s.fieldLabel}>STATUS</Text>
              <View style={s.segmentRow}>
                {TASK_STATUSES.map((st) => {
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
                  {isEdit ? 'Update Task' : 'Create Task'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Multi-Select Team Member Modal */}
      <Modal
        visible={assigneeModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setAssigneeModalOpen(false)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Team Members</Text>
              <TouchableOpacity onPress={() => setAssigneeModalOpen(false)} hitSlop={10}>
                <X size={20} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <View style={s.modalSearchWrap}>
              <Search size={15} color={C.textMuted} />
              <TextInput
                style={s.modalSearchInput}
                placeholder="Search team members..."
                placeholderTextColor={C.textMuted}
                value={assigneeSearch}
                onChangeText={setAssigneeSearch}
              />
            </View>

            <FlatList
              data={filteredMembers}
              keyExtractor={(item) => item._id}
              contentContainerStyle={{ paddingBottom: 16 }}
              renderItem={({ item }) => {
                const isSelected = selectedAssignees.some(
                  (m) => String(m._id) === String(item._id)
                );
                return (
                  <TouchableOpacity
                    style={[s.optionRow, isSelected && s.optionRowActive]}
                    onPress={() => toggleMember(item)}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <User size={13} color={C.caramelText} />
                        <Text style={s.optionTitle}>{item.name}</Text>
                      </View>
                      <Text style={s.optionSub}>
                        @{item.username} • {item.role}
                      </Text>
                    </View>
                    {isSelected && <Check size={18} color={C.caramel} strokeWidth={2.5} />}
                  </TouchableOpacity>
                );
              }}
            />

            <TouchableOpacity
              style={s.doneModalBtn}
              onPress={() => setAssigneeModalOpen(false)}
            >
              <Text style={s.doneModalText}>
                Done ({selectedAssignees.length} selected)
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Optional Project Picker Modal */}
      <Modal
        visible={projectModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setProjectModalOpen(false)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Project (Optional)</Text>
              <TouchableOpacity onPress={() => setProjectModalOpen(false)} hitSlop={10}>
                <X size={20} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <View style={s.modalSearchWrap}>
              <Search size={15} color={C.textMuted} />
              <TextInput
                style={s.modalSearchInput}
                placeholder="Search project..."
                placeholderTextColor={C.textMuted}
                value={projectSearch}
                onChangeText={setProjectSearch}
              />
            </View>

            <FlatList
              data={filteredProjects}
              keyExtractor={(item) => item._id}
              contentContainerStyle={{ paddingBottom: 16 }}
              ListHeaderComponent={
                selectedProject ? (
                  <TouchableOpacity
                    style={s.optionRow}
                    onPress={() => {
                      setSelectedProject(null);
                      setProjectModalOpen(false);
                    }}
                  >
                    <Text style={{ fontFamily: 'Outfit-Medium', fontSize: 13, color: C.coralText }}>
                      Clear Project Link
                    </Text>
                  </TouchableOpacity>
                ) : null
              }
              renderItem={({ item }) => {
                const isSelected = selectedProject?._id === item._id;
                return (
                  <TouchableOpacity
                    style={[s.optionRow, isSelected && s.optionRowActive]}
                    onPress={() => {
                      setSelectedProject(item);
                      setProjectModalOpen(false);
                      setProjectSearch('');
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <FolderKanban size={13} color={C.caramelText} />
                        <Text style={s.optionTitle}>{item.projectTitle}</Text>
                      </View>
                      <Text style={s.optionSub}>
                        {item.organizationName || item.clientDetails?.organizationName || 'Client'}
                      </Text>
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
    justifyContent: 'space-between',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  selectedText: { fontFamily: 'Outfit-SemiBold', fontSize: 14, color: C.text },
  placeholderText: { fontFamily: 'Outfit-Regular', fontSize: 14, color: C.textMuted },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramel,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  selectedChipText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
  manualRow: { flexDirection: 'row', gap: 8 },
  manualInput: {
    flex: 1,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.text,
  },
  manualAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.caramel,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  manualAddText: { fontFamily: 'Outfit-Bold', fontSize: 12.5, color: '#FFFFFF' },
  extChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DBEAFE',
    borderWidth: 1,
    borderColor: '#93C5FD',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  extChipText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: '#1D4ED8' },
  mediaCount: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mediaThumbWrap: { position: 'relative' },
  mediaThumb: {
    width: 68,
    height: 68,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  mediaRemoveBtn: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaAddBox: {
    width: 68,
    height: 68,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: C.caramel,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  mediaAddText: { fontFamily: 'Outfit-SemiBold', fontSize: 11, color: C.caramelText },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  segmentText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub },
  segmentTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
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
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 8,
    backgroundColor: C.bg,
  },
  optionRowActive: { borderColor: C.caramel, backgroundColor: C.caramelBg },
  optionTitle: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.text },
  optionSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub, marginTop: 2 },
  doneModalBtn: {
    backgroundColor: C.caramel,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  doneModalText: { fontFamily: 'Outfit-Bold', fontSize: 14, color: '#FFFFFF' },
});
