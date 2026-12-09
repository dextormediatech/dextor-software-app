import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  FolderKanban,
  Search,
  Clock,
  Users,
  Image as ImageIcon,
  CheckSquare,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getUser } from '@/utils/storage';
import { getCached, setCached } from '@/utils/cache';
import { toast } from '@/components/ui/ToastProvider';
import DataView from '@/components/DataView';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';

const FILTERS = ['All', 'Pending', 'In Progress', 'Completed'];

const STATUS_STYLES = {
  Pending: { bg: '#FEF3C7', text: '#B45309' },
  'In Progress': { bg: '#DBEAFE', text: '#1D4ED8' },
  Completed: { bg: '#DCFCE7', text: '#15803D' },
};

export default function TasksScreen() {
  const [tasks, setTasks] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const fetchTasks = useCallback(async (isRefresh = false) => {
    try {
      const u = await getUser();
      if (u) setCurrentUser(u);
    } catch {}

    const cached = await getCached('tasks');
    if (Array.isArray(cached) && !isRefresh) {
      setTasks(cached);
      setLoading(false);
    }

    try {
      if (!isRefresh && !cached) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_TASKS);
      if (res.status === 404) {
        setTasks([]);
        setCached('tasks', []);
        return;
      }
      const data = await res.json();
      const list = data.success && Array.isArray(data.data) ? data.data : [];
      setTasks(list);
      setCached('tasks', list);
    } catch {
      if (!cached) toast.error('Connection Issue', 'Unable to fetch tasks.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchTasks(tasks.length > 0);
    }, [fetchTasks])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      const matchesFilter = filter === 'All' || t.status === filter;
      const allNames = [
        ...(t.assigneeDetails || []).map((a) => a.name),
        ...(t.externalAssignees || []),
      ]
        .join(' ')
        .toLowerCase();
      const matchesSearch =
        !q ||
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.projectDetails?.projectTitle || '').toLowerCase().includes(q) ||
        allNames.includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [tasks, filter, search]);

  const canDelete = (item) => {
    if (!currentUser) return false;
    if (currentUser.role === 'owner') return true;
    return String(item.createdBy || '') === String(currentUser._id || currentUser.userId || '');
  };

  const handleDelete = (item) => {
    Alert.alert('Delete Task', `Delete "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await authFetch(ENDPOINTS.DELETE_TASK(item._id), {
              method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
              throw new Error(data.message || 'Delete failed');
            }
            const next = tasks.filter((t) => t._id !== item._id);
            setTasks(next);
            setCached('tasks', next);
            toast.success('Deleted', 'Task removed.');
          } catch (err) {
            toast.error('Delete Failed', err.message || 'Could not delete task.');
          }
        },
      },
    ]);
  };

  const openDetail = (item) => {
    router.push({
      pathname: '/tasks/task-detail',
      params: { id: item._id },
    });
  };

  const renderListItem = (item) => {
    const stStyle = STATUS_STYLES[item.status] || STATUS_STYLES.Pending;
    const teamNames = (item.assigneeDetails || []).map((a) => a.name).filter(Boolean);
    const extNames = item.externalAssignees || [];
    const totalAssignees = teamNames.length + extNames.length;
    const mediaCount = Array.isArray(item.mediaAssets) ? item.mediaAssets.length : 0;

    return (
      <TouchableOpacity
        style={s.card}
        onPress={() => openDetail(item)}
        activeOpacity={0.85}
      >
        <View style={s.cardTop}>
          <Text style={s.taskTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={[s.statusBadge, { backgroundColor: stStyle.bg }]}>
            <Text style={[s.statusText, { color: stStyle.text }]}>{item.status}</Text>
          </View>
        </View>

        {item.description ? (
          <Text style={s.descText} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}

        <View style={s.chipsRow}>
          {item.projectDetails?.projectTitle ? (
            <View style={s.infoChip}>
              <FolderKanban size={12} color={C.caramelText} />
              <Text style={s.infoChipText} numberOfLines={1}>
                {item.projectDetails.projectTitle}
              </Text>
            </View>
          ) : null}

          {item.timeline ? (
            <View style={s.infoChip}>
              <Clock size={12} color={C.textSub} />
              <Text style={s.infoChipText}>{item.timeline}</Text>
            </View>
          ) : null}

          {mediaCount > 0 ? (
            <View style={s.infoChip}>
              <ImageIcon size={12} color={C.caramelText} />
              <Text style={s.infoChipText}>{mediaCount} media</Text>
            </View>
          ) : null}
        </View>

        {totalAssignees > 0 && (
          <View style={s.assigneeRow}>
            <Users size={12} color={C.textSub} />
            <Text style={s.assigneeText} numberOfLines={1}>
              {[...teamNames, ...extNames.map((n) => `${n} (Ext)`)].join(', ')}
            </Text>
          </View>
        )}

        {item.createdByName ? (
          <Text style={s.createdByText} numberOfLines={1}>
            Created by {item.createdByName}
          </Text>
        ) : null}

        <View style={s.cardFooter}>
          <TouchableOpacity
            style={s.actionBtn}
            onPress={() =>
              router.push({
                pathname: '/tasks/task-form',
                params: { id: item._id },
              })
            }
            activeOpacity={0.8}
          >
            <Pencil size={13} color={C.text} />
            <Text style={s.actionBtnText}>Edit</Text>
          </TouchableOpacity>
          {canDelete(item) && (
            <TouchableOpacity
              style={[s.actionBtn, s.deleteBtn]}
              onPress={() => handleDelete(item)}
              activeOpacity={0.8}
            >
              <Trash2 size={13} color={C.coralText} />
              <Text style={[s.actionBtnText, { color: C.coralText }]}>Delete</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderTileItem = (item) => {
    const stStyle = STATUS_STYLES[item.status] || STATUS_STYLES.Pending;
    const count =
      (item.assigneeDetails?.length || 0) + (item.externalAssignees?.length || 0);
    return (
      <TouchableOpacity
        style={s.tileCard}
        onPress={() => openDetail(item)}
        activeOpacity={0.85}
      >
        <View style={s.tileTop}>
          <View style={[s.statusBadge, { backgroundColor: stStyle.bg }]}>
            <Text style={[s.statusText, { color: stStyle.text, fontSize: 10 }]}>
              {item.status}
            </Text>
          </View>
          <TouchableOpacity
            hitSlop={6}
            onPress={() =>
              router.push({
                pathname: '/tasks/task-form',
                params: { id: item._id },
              })
            }
          >
            <Pencil size={13} color={C.textSub} />
          </TouchableOpacity>
        </View>

        <Text style={s.tileTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={s.tileSub} numberOfLines={1}>
          {item.projectDetails?.projectTitle || 'General Task'}
        </Text>
        <Text style={s.tileMeta} numberOfLines={1}>
          {count} {count === 1 ? 'assignee' : 'assignees'}
          {item.timeline ? ` • ${item.timeline}` : ''}
        </Text>
        {item.createdByName ? (
          <Text style={s.tileSub} numberOfLines={1}>
            By {item.createdByName}
          </Text>
        ) : null}
      </TouchableOpacity>
    );
  };

  const tableColumns = [
    {
      key: 'title',
      title: 'Task',
      width: 170,
      render: (item) => (
        <View>
          <Text style={s.tableBold} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={s.tableSub} numberOfLines={1}>
            {item.projectDetails?.projectTitle || 'General'}
            {item.createdByName ? ` • By ${item.createdByName}` : ''}
          </Text>
        </View>
      ),
    },
    {
      key: 'assignees',
      title: 'Assignees',
      width: 150,
      render: (item) => (
        <Text style={s.tableSub} numberOfLines={2}>
          {[
            ...(item.assigneeDetails || []).map((a) => a.name),
            ...(item.externalAssignees || []),
          ].join(', ') || '—'}
        </Text>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      width: 100,
      render: (item) => {
        const stStyle = STATUS_STYLES[item.status] || STATUS_STYLES.Pending;
        return (
          <View style={[s.statusBadge, { backgroundColor: stStyle.bg, alignSelf: 'flex-start' }]}>
            <Text style={[s.statusText, { color: stStyle.text, fontSize: 10.5 }]}>
              {item.status}
            </Text>
          </View>
        );
      },
    },
  ];

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={s.backBtn}>
          <ArrowLeft size={20} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Tasks</Text>
          <Text style={s.headerSub}>Team &amp; freelancer task assignments</Text>
        </View>
        <TouchableOpacity
          style={s.addBtn}
          onPress={() => router.push('/tasks/task-form')}
          activeOpacity={0.85}
        >
          <Plus size={15} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={s.addBtnText}>New</Text>
        </TouchableOpacity>
        <DrawerAvatarButton />
      </View>

      <View style={s.searchWrap}>
        <Search size={15} color={C.textMuted} />
        <TextInput
          style={s.searchInput}
          placeholder="Search task, assignee, or project..."
          placeholderTextColor={C.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={s.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filterRow}
        >
          {FILTERS.map((f) => {
            const active = filter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[s.filterChip, active && s.filterChipActive]}
                onPress={() => setFilter(f)}
              >
                <Text style={[s.filterText, active && s.filterTextActive]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id}
        loading={loading}
        loadingText="Loading tasks…"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchTasks(true);
        }}
        renderListItem={renderListItem}
        renderTileItem={renderTileItem}
        tableColumns={tableColumns}
        onRowPress={openDetail}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'task' : 'tasks'}`}
        statusLabel="Task Board"
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <CheckSquare size={30} color={C.caramel} />
            <Text style={s.emptyTitle}>No Tasks Found</Text>
            <Text style={s.emptySub}>
              Create a task and assign team members or freelancers.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: 'Outfit-Bold', fontSize: 19, color: C.text },
  headerSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.caramel,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addBtnText: { fontFamily: 'Outfit-Bold', fontSize: 12.5, color: '#FFFFFF' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 18,
    marginBottom: 10,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.text,
    paddingVertical: 0,
  },
  filterWrap: { marginBottom: 10 },
  filterRow: { paddingHorizontal: 18, gap: 8 },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  filterText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub },
  filterTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 8,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  taskTitle: { fontFamily: 'Outfit-Bold', fontSize: 15, color: C.text, flex: 1 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontFamily: 'Outfit-SemiBold', fontSize: 11 },
  descText: { fontFamily: 'Outfit-Regular', fontSize: 13, color: C.textSub, lineHeight: 18 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  infoChipText: { fontFamily: 'Outfit-Medium', fontSize: 11.5, color: C.text },
  assigneeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  assigneeText: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub, flex: 1 },
  createdByText: { fontFamily: 'Outfit-Medium', fontSize: 11.5, color: C.textMuted },
  cardFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 8,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  deleteBtn: { backgroundColor: C.coralBg, borderColor: 'rgba(239, 68, 68, 0.2)' },
  actionBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },
  tileCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    gap: 5,
  },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tileTitle: { fontFamily: 'Outfit-Bold', fontSize: 13.5, color: C.text },
  tileSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub },
  tileMeta: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.caramelText },
  tableBold: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },
  tableSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub },
  emptyBox: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontFamily: 'Outfit-Bold', fontSize: 16, color: C.text },
  emptySub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    textAlign: 'center',
    paddingHorizontal: 28,
  },
});
