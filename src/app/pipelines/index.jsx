import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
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
  CalendarClock,
} from 'lucide-react-native';

import { C, formatDisplayDate } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached } from '@/utils/cache';
import { toast } from '@/components/ui/ToastProvider';
import { cancelPipelineReminder } from '@/utils/pipelineNotifications';
import DataView from '@/components/DataView';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';

const FILTERS = ['All', 'Active', 'Inactive'];

const isPastDate = (dateVal) => {
  if (!dateVal) return false;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  return d < startOfToday;
};

export default function PipelinesScreen() {
  const [pipelines, setPipelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');

  const fetchPipelines = useCallback(async (isRefresh = false) => {
    const cached = await getCached('pipelines');
    if (Array.isArray(cached) && !isRefresh) {
      setPipelines(cached);
      setLoading(false);
    }
    try {
      if (!isRefresh && !cached) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_PIPELINES);
      if (res.status === 404) {
        setPipelines([]);
        setCached('pipelines', []);
        return;
      }
      const data = await res.json();
      const list = data.success && Array.isArray(data.data) ? data.data : [];
      setPipelines(list);
      setCached('pipelines', list);
    } catch {
      if (!cached) toast.error('Connection Issue', 'Unable to fetch pipelines.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchPipelines(pipelines.length > 0);
    }, [fetchPipelines])
  );

  const filtered = useMemo(() => {
    const getTime = (p) => {
      const t = new Date(p.date).getTime();
      return Number.isNaN(t) ? 0 : t;
    };

    const list = pipelines.filter((p) => {
      const past = isPastDate(p.date);
      if (filter === 'Active') return !past;
      if (filter === 'Inactive') return past;
      return true;
    });

    return [...list].sort((a, b) => {
      const aPast = isPastDate(a.date);
      const bPast = isPastDate(b.date);

      // In "All", show upcoming/present pipelines before past pipelines
      if (aPast !== bPast) return aPast ? 1 : -1;

      const aTime = getTime(a);
      const bTime = getTime(b);

      // Present: nearest upcoming date first (ascending)
      // Past: most recently passed date first (descending)
      return aPast ? bTime - aTime : aTime - bTime;
    });
  }, [pipelines, filter]);

  const handleDelete = (item) => {
    Alert.alert('Delete Pipeline', `Delete "${item.occasion}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await authFetch(ENDPOINTS.DELETE_PIPELINE(item._id), {
              method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
              throw new Error(data.message || 'Delete failed');
            }
            if (item.notificationId) {
              await cancelPipelineReminder(item.notificationId);
            }
            setPipelines((prev) => prev.filter((p) => p._id !== item._id));
            toast.success('Deleted', 'Pipeline removed.');
          } catch (err) {
            toast.error('Delete Failed', err.message || 'Could not delete pipeline.');
          }
        },
      },
    ]);
  };

  const renderListItem = (item) => {
    const past = isPastDate(item.date);
    return (
      <View style={[s.card, past && s.cardPast]}>
        <View style={s.cardBody}>
          <View style={s.topRow}>
            <View style={s.datePill}>
              <Text style={s.dateText}>{formatDisplayDate(item.date)}</Text>
            </View>
            <View
              style={[
                s.statusPill,
                { backgroundColor: past ? C.slateBg : C.caramelBg },
              ]}
            >
              <Text
                style={[
                  s.statusText,
                  { color: past ? C.slateText : C.caramelText },
                ]}
              >
                {past ? 'Inactive' : 'Active'}
              </Text>
            </View>
          </View>

          <Text style={[s.occasion, past && s.occasionPast]}>
            {item.occasion}
          </Text>

          {item.clientOrganization ? (
            <Text style={s.orgText}>{item.clientOrganization}</Text>
          ) : null}

          <View style={s.actions}>
            <TouchableOpacity
              style={s.actionBtn}
              onPress={() =>
                router.push({
                  pathname: '/pipelines/pipeline-form',
                  params: { id: item._id },
                })
              }
            >
              <Pencil size={14} color={C.text} />
              <Text style={s.actionText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.actionBtn}
              onPress={() => handleDelete(item)}
            >
              <Trash2 size={14} color={C.danger} />
              <Text style={[s.actionText, { color: C.danger }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderTileItem = (item) => {
    const past = isPastDate(item.date);
    return (
      <View style={[s.tileCard, past && s.cardPast]}>
        <View style={s.tileTop}>
          <View
            style={[
              s.statusPill,
              { backgroundColor: past ? C.slateBg : C.caramelBg },
            ]}
          >
            <Text
              style={[
                s.statusText,
                { color: past ? C.slateText : C.caramelText, fontSize: 10 },
              ]}
            >
              {past ? 'Inactive' : 'Active'}
            </Text>
          </View>
          <View style={s.tileIcons}>
            <TouchableOpacity
              hitSlop={6}
              onPress={() =>
                router.push({
                  pathname: '/pipelines/pipeline-form',
                  params: { id: item._id },
                })
              }
            >
              <Pencil size={13} color={C.textSub} />
            </TouchableOpacity>
            <TouchableOpacity hitSlop={6} onPress={() => handleDelete(item)}>
              <Trash2 size={13} color={C.danger} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={s.tileDate}>{formatDisplayDate(item.date)}</Text>
        <Text style={[s.tileOccasion, past && s.occasionPast]} numberOfLines={3}>
          {item.occasion}
        </Text>
        {item.clientOrganization ? (
          <Text style={s.tileOrg} numberOfLines={1}>
            {item.clientOrganization}
          </Text>
        ) : null}
      </View>
    );
  };

  const tableColumns = [
    {
      key: 'date',
      title: 'Date',
      width: 115,
      render: (item) => (
        <Text style={s.tableDate} numberOfLines={1}>
          {formatDisplayDate(item.date)}
        </Text>
      ),
    },
    {
      key: 'occasion',
      title: 'Occasion',
      width: 190,
      render: (item) => (
        <Text style={s.tableBold} numberOfLines={2}>
          {item.occasion}
        </Text>
      ),
    },
    {
      key: 'organization',
      title: 'Organization',
      width: 140,
      render: (item) => (
        <Text style={s.tableSub} numberOfLines={1}>
          {item.clientOrganization || '—'}
        </Text>
      ),
    },
    {
      key: 'status',
      title: 'Category',
      width: 90,
      align: 'center',
      render: (item) => {
        const past = isPastDate(item.date);
        return (
          <View
            style={[
              s.statusPill,
              { backgroundColor: past ? C.slateBg : C.caramelBg },
            ]}
          >
            <Text
              style={[
                s.statusText,
                { color: past ? C.slateText : C.caramelText, fontSize: 10.5 },
              ]}
            >
              {past ? 'Inactive' : 'Active'}
            </Text>
          </View>
        );
      },
    },
    {
      key: 'actions',
      title: 'Actions',
      width: 85,
      align: 'center',
      render: (item) => (
        <View style={s.tableActions}>
          <TouchableOpacity
            hitSlop={6}
            onPress={() =>
              router.push({
                pathname: '/pipelines/pipeline-form',
                params: { id: item._id },
              })
            }
          >
            <Pencil size={14} color={C.text} />
          </TouchableOpacity>
          <TouchableOpacity hitSlop={6} onPress={() => handleDelete(item)}>
            <Trash2 size={14} color={C.danger} />
          </TouchableOpacity>
        </View>
      ),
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
          <Text style={s.headerTitle}>Pipelines</Text>
          <Text style={s.headerSub}>Stacked meetings &amp; scheduled reminders</Text>
        </View>
        <DrawerAvatarButton />
      </View>

      <View style={s.sectionBar}>
        <View style={s.filterRow}>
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
        </View>

        <TouchableOpacity
          style={s.addBtn}
          onPress={() => router.push('/pipelines/pipeline-form')}
          activeOpacity={0.85}
        >
          <Plus size={14} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={s.addBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id}
        loading={loading && pipelines.length === 0}
        loadingText="Loading pipelines..."
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchPipelines(true);
        }}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'Pipeline' : 'Pipelines'}`}
        statusLabel={filter}
        defaultViewMode="list"
        renderListItem={renderListItem}
        renderTileItem={renderTileItem}
        tableColumns={tableColumns}
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <CalendarClock size={32} color={C.caramelText} />
            <Text style={s.emptyTitle}>No pipelines found</Text>
            <Text style={s.emptySub}>
              {filter === 'Inactive'
                ? 'No inactive pipelines recorded.'
                : 'Add a meeting or occasion to get a reminder on that day.'}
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
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: 'Outfit-Bold', fontSize: 18, color: C.text },
  headerSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.caramelDark,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  addBtnText: { fontFamily: 'Outfit-Bold', fontSize: 13, color: '#FFFFFF' },
  sectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: {
    backgroundColor: C.caramelDark,
    borderColor: C.caramelDark,
  },
  filterText: { fontFamily: 'Outfit-Medium', fontSize: 13, color: C.textSub },
  filterTextActive: { color: '#FFFFFF', fontFamily: 'Outfit-Bold' },
  emptyBox: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontFamily: 'Outfit-Bold', fontSize: 16, color: C.text },
  emptySub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardPast: { opacity: 0.78, backgroundColor: C.inputBg },
  cardBody: { flex: 1, gap: 6 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  datePill: {
    backgroundColor: C.caramelBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  dateText: { fontFamily: 'Outfit-Bold', fontSize: 11.5, color: C.caramelText },
  statusPill: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999 },
  statusText: { fontFamily: 'Outfit-Bold', fontSize: 11 },
  occasion: { fontFamily: 'Outfit-SemiBold', fontSize: 14.5, color: C.text, lineHeight: 20 },
  occasionPast: { color: C.textSub },
  orgText: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 14,
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },

  // Tile styles
  tileCard: {
    backgroundColor: C.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    gap: 6,
  },
  tileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileIcons: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  tileDate: {
    fontFamily: 'Outfit-Bold',
    fontSize: 11,
    color: C.caramelText,
  },
  tileOccasion: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13.5,
    color: C.text,
    lineHeight: 18,
  },
  tileOrg: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textSub,
  },

  // Table styles
  tableDate: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.caramelText },
  tableBold: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },
  tableSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  tableActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
