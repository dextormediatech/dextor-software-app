import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Linking,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import {
  ArrowLeft,
  Pencil,
  Users,
  FolderKanban,
  Clock,
  Image as ImageIcon,
  Download,
} from 'lucide-react-native';

import { C, formatDisplayDate } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { invalidateCache } from '@/utils/cache';
import { toast } from '@/components/ui/ToastProvider';

const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [downloadingIdx, setDownloadingIdx] = useState(null);

  const loadTask = useCallback(async () => {
    if (!id) return;
    try {
      const res = await authFetch(ENDPOINTS.GET_TASK_BY_ID(String(id)));
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setTask(json.data);
      } else {
        toast.error('Load Failed', json.message || 'Could not load task.');
      }
    } catch {
      toast.error('Connection Issue', 'Unable to fetch task.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadTask();
    }, [loadTask])
  );

  const handleStatusChange = async (nextStatus) => {
    if (!task?._id || task.status === nextStatus) return;
    try {
      setUpdatingStatus(true);
      const res = await authFetch(ENDPOINTS.UPDATE_TASK_STATUS(task._id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error('Update Failed', json.message || 'Could not update status.');
        return;
      }
      setTask(json.data);
      await invalidateCache('tasks');
      toast.success('Status Updated', `Task marked ${nextStatus}.`);
    } catch {
      toast.error('Network Error', 'Unable to update task status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDownloadMedia = async (uri, idx) => {
    try {
      setDownloadingIdx(idx);
      const extMatch = String(uri).match(/\.(png|jpe?g|webp|gif|pdf)(\?|$)/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
      const fileName = `task_media_${task?._id || 'asset'}_${idx + 1}.${ext}`;
      const destFile = new File(Paths.cache, fileName);
      if (destFile.exists) {
        destFile.delete();
      }

      const downloaded = await File.downloadFileAsync(uri, destFile);
      const localUri = downloaded?.uri || destFile.uri;

      if (localUri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(localUri, {
          dialogTitle: `Save ${fileName}`,
        });
        return;
      }

      await Linking.openURL(uri);
    } catch {
      Linking.openURL(uri).catch(() =>
        toast.error('Download Failed', 'Could not download media asset.')
      );
    } finally {
      setDownloadingIdx(null);
    }
  };

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={s.backBtn}>
          <ArrowLeft size={20} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Task Details</Text>
          <Text style={s.headerSub}>
            {task?.createdByName ? `Created by ${task.createdByName}` : 'Task Overview'}
          </Text>
        </View>
        {task && (
          <TouchableOpacity
            style={s.editBtn}
            onPress={() =>
              router.push({
                pathname: '/tasks/task-form',
                params: { id: task._id },
              })
            }
          >
            <Pencil size={14} color={C.caramelText} />
            <Text style={s.editBtnText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.caramel} />
        </View>
      ) : !task ? (
        <View style={s.center}>
          <Text style={s.emptyText}>Task not found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={s.card}>
            <Text style={s.taskTitle}>{task.title}</Text>
            {task.description ? (
              <Text style={s.descText}>{task.description}</Text>
            ) : null}

            <View style={s.metaList}>
              {task.projectDetails?.projectTitle ? (
                <View style={s.metaRow}>
                  <FolderKanban size={15} color={C.caramelText} />
                  <Text style={s.metaText}>
                    Project: {task.projectDetails.projectTitle}
                  </Text>
                </View>
              ) : null}
              {task.timeline ? (
                <View style={s.metaRow}>
                  <Clock size={15} color={C.textSub} />
                  <Text style={s.metaText}>Timeline: {task.timeline}</Text>
                </View>
              ) : null}
              {task.createdAt ? (
                <Text style={s.dateSub}>
                  Created on {formatDisplayDate(task.createdAt)}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Status Switcher */}
          <View style={s.card}>
            <Text style={s.sectionTitle}>Task Status</Text>
            <View style={s.segmentRow}>
              {TASK_STATUSES.map((st) => {
                const active = task.status === st;
                const handleDownloadMedia = async (uri, idx) => {
    try {
      setDownloadingIdx(idx);
      const extMatch = String(uri).match(/\.(png|jpe?g|webp|gif|pdf)(\?|$)/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
      const fileName = `task_media_${task?._id || 'asset'}_${idx + 1}.${ext}`;
      const destFile = new File(Paths.cache, fileName);
      if (destFile.exists) {
        destFile.delete();
      }

      const downloaded = await File.downloadFileAsync(uri, destFile);
      const localUri = downloaded?.uri || destFile.uri;

      if (localUri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(localUri, {
          dialogTitle: `Save ${fileName}`,
        });
        return;
      }

      await Linking.openURL(uri);
    } catch {
      Linking.openURL(uri).catch(() =>
        toast.error('Download Failed', 'Could not download media asset.')
      );
    } finally {
      setDownloadingIdx(null);
    }
  };

  return (
                  <TouchableOpacity
                    key={st}
                    style={[s.segmentBtn, active && s.segmentBtnActive]}
                    onPress={() => handleStatusChange(st)}
                    disabled={updatingStatus}
                    activeOpacity={0.8}
                  >
                    <Text style={[s.segmentText, active && s.segmentTextActive]}>
                      {st}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Assignees */}
          <View style={s.card}>
            <View style={s.sectionHeader}>
              <Users size={15} color={C.caramelText} />
              <Text style={s.sectionTitle}>Assigned To</Text>
            </View>

            <View style={s.chipsWrap}>
              {(task.assigneeDetails || []).map((a) => (
                <View key={a._id} style={s.teamChip}>
                  <Text style={s.teamChipText}>{a.name}</Text>
                </View>
              ))}
              {(task.externalAssignees || []).map((name) => (
                <View key={name} style={s.extChip}>
                  <Text style={s.extChipText}>{name} (Freelancer)</Text>
                </View>
              ))}
              {!(task.assigneeDetails?.length || task.externalAssignees?.length) && (
                <Text style={s.emptySub}>No assignees listed.</Text>
              )}
            </View>
          </View>

          {/* Media Assets */}
          {Array.isArray(task.mediaAssets) && task.mediaAssets.length > 0 && (
            <View style={s.card}>
              <View style={s.sectionHeader}>
                <ImageIcon size={15} color={C.caramelText} />
                <Text style={s.sectionTitle}>
                  Media Assets ({task.mediaAssets.length})
                </Text>
              </View>
              <View style={s.mediaGrid}>
                {task.mediaAssets.map((uri, idx) => (
                  <View key={`${idx}-${uri}`} style={s.mediaBox}>
                    <Image source={{ uri }} style={s.mediaImg} />
                    <TouchableOpacity
                      style={s.downloadBtn}
                      onPress={() => handleDownloadMedia(uri, idx)}
                      disabled={downloadingIdx === idx}
                      activeOpacity={0.85}
                    >
                      {downloadingIdx === idx ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Download size={12} color="#FFFFFF" />
                          <Text style={s.downloadText}>Download</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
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
  headerSub: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramel,
  },
  editBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.caramelText },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: 'Outfit-Medium', fontSize: 14, color: C.textSub },
  scrollContent: { padding: 18, gap: 14 },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    gap: 10,
  },
  taskTitle: { fontFamily: 'Outfit-Bold', fontSize: 17, color: C.text },
  descText: { fontFamily: 'Outfit-Regular', fontSize: 13.5, color: C.textSub, lineHeight: 20 },
  metaList: { gap: 6, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontFamily: 'Outfit-Medium', fontSize: 13, color: C.text },
  dateSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textMuted, marginTop: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sectionTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 14.5, color: C.text },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  segmentText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub },
  segmentTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  teamChip: {
    backgroundColor: C.caramelBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  teamChipText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
  extChip: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  extChipText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: '#1D4ED8' },
  emptySub: { fontFamily: 'Outfit-Regular', fontSize: 13, color: C.textMuted },
  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mediaBox: {
    width: 104,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    backgroundColor: C.bg,
  },
  mediaImg: {
    width: '100%',
    height: 92,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: C.caramel,
    paddingVertical: 6,
  },
  downloadText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: '#FFFFFF',
  },
});
