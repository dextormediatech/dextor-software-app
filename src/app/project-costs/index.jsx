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
  Calendar,
  Wallet,
  IndianRupee,
} from 'lucide-react-native';

import { C, formatDisplayDate } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached } from '@/utils/cache';
import { toast } from '@/components/ui/ToastProvider';
import DataView from '@/components/DataView';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';

const CATEGORIES = [
  'All',
  'Staff Payout',
  'Rent',
  'Vendor / Software',
  'Marketing / Ads',
  'Other',
];

export default function ProjectCostsScreen() {
  const [costs, setCosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  const fetchCosts = useCallback(async (isRefresh = false) => {
    const cached = await getCached('project_costs');
    if (Array.isArray(cached) && !isRefresh) {
      setCosts(cached);
      setLoading(false);
    }
    try {
      if (!isRefresh && !cached) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_PROJECT_COSTS);
      if (res.status === 404) {
        setCosts([]);
        setCached('project_costs', []);
        return;
      }
      const data = await res.json();
      const list = data.success && Array.isArray(data.data) ? data.data : [];
      setCosts(list);
      setCached('project_costs', list);
    } catch {
      if (!cached) toast.error('Connection Issue', 'Unable to fetch project expenses.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchCosts(costs.length > 0);
    }, [fetchCosts])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return costs.filter((c) => {
      const matchesCat = category === 'All' || c.category === category;
      const matchesSearch =
        !q ||
        (c.title || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q) ||
        (c.projectDetails?.projectTitle || '').toLowerCase().includes(q) ||
        (c.projectDetails?.organizationName || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [costs, category, search]);

  const totalFilteredCost = useMemo(
    () => filtered.reduce((sum, c) => sum + (Number(c.amount) || 0), 0),
    [filtered]
  );

  const handleDelete = (item) => {
    Alert.alert('Delete Expense', `Delete "${item.title}" (₹${item.amount})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await authFetch(ENDPOINTS.DELETE_PROJECT_COST(item._id), {
              method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
              throw new Error(data.message || 'Delete failed');
            }
            const next = costs.filter((c) => c._id !== item._id);
            setCosts(next);
            setCached('project_costs', next);
            toast.success('Deleted', 'Project expense removed.');
          } catch (err) {
            toast.error('Delete Failed', err.message || 'Could not delete expense.');
          }
        },
      },
    ]);
  };

  const renderListItem = (item) => (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={s.catPill}>
          <Text style={s.catText}>{item.category}</Text>
        </View>
        <View style={s.amountRow}>
          <IndianRupee size={14} color={C.coralText} strokeWidth={2.4} />
          <Text style={s.amountVal}>
            {Number(item.amount || 0).toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <Text style={s.titleText}>{item.title}</Text>

      <View style={s.metaLine}>
        <FolderKanban size={13} color={C.caramelText} />
        <Text style={s.metaText} numberOfLines={1}>
          {item.projectDetails?.projectTitle || 'Project'}
          {item.projectDetails?.organizationName
            ? ` (${item.projectDetails.organizationName})`
            : ''}
        </Text>
      </View>

      <View style={s.metaLine}>
        <Calendar size={12} color={C.textSub} />
        <Text style={s.dateText}>{formatDisplayDate(item.date || item.createdAt)}</Text>
      </View>

      {item.notes ? (
        <Text style={s.notesText} numberOfLines={2}>
          {item.notes}
        </Text>
      ) : null}

      <View style={s.cardFooter}>
        <TouchableOpacity
          style={s.actionBtn}
          onPress={() =>
            router.push({
              pathname: '/project-costs/cost-form',
              params: { id: item._id },
            })
          }
          activeOpacity={0.8}
        >
          <Pencil size={13} color={C.text} />
          <Text style={s.actionBtnText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.actionBtn, s.deleteBtn]}
          onPress={() => handleDelete(item)}
          activeOpacity={0.8}
        >
          <Trash2 size={13} color={C.coralText} />
          <Text style={[s.actionBtnText, { color: C.coralText }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderTileItem = (item) => (
    <View style={s.tileCard}>
      <View style={s.tileTop}>
        <View style={s.catPill}>
          <Text style={[s.catText, { fontSize: 10 }]}>{item.category}</Text>
        </View>
        <View style={s.tileIcons}>
          <TouchableOpacity
            hitSlop={6}
            onPress={() =>
              router.push({
                pathname: '/project-costs/cost-form',
                params: { id: item._id },
              })
            }
          >
            <Pencil size={13} color={C.textSub} />
          </TouchableOpacity>
          <TouchableOpacity hitSlop={6} onPress={() => handleDelete(item)}>
            <Trash2 size={13} color={C.coralText} />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={s.tileTitle} numberOfLines={2}>
        {item.title}
      </Text>
      <Text style={s.tileSub} numberOfLines={1}>
        {item.projectDetails?.projectTitle || 'Project'}
      </Text>
      <Text style={s.tileDate}>{formatDisplayDate(item.date || item.createdAt)}</Text>
      <Text style={s.tileAmt}>₹{Number(item.amount || 0).toLocaleString('en-IN')}</Text>
    </View>
  );

  const tableColumns = [
    {
      key: 'title',
      title: 'Expense',
      width: 150,
      render: (item) => (
        <View>
          <Text style={s.tableBold} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={s.tableSub} numberOfLines={1}>
            {item.category}
          </Text>
        </View>
      ),
    },
    {
      key: 'project',
      title: 'Project',
      width: 150,
      render: (item) => (
        <Text style={s.tableSub} numberOfLines={2}>
          {item.projectDetails?.projectTitle || '—'}
        </Text>
      ),
    },
    {
      key: 'amount',
      title: 'Amount',
      width: 100,
      align: 'right',
      render: (item) => (
        <Text style={s.tableBold}>
          ₹{Number(item.amount || 0).toLocaleString('en-IN')}
        </Text>
      ),
    },
    {
      key: 'date',
      title: 'Date',
      width: 100,
      render: (item) => (
        <Text style={s.tableSub}>{formatDisplayDate(item.date || item.createdAt)}</Text>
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
          <Text style={s.headerTitle}>Project Costs</Text>
          <Text style={s.headerSub}>Track expenses against each project</Text>
        </View>
        <TouchableOpacity
          style={s.addBtn}
          onPress={() => router.push('/project-costs/cost-form')}
          activeOpacity={0.85}
        >
          <Plus size={15} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={s.addBtnText}>Add</Text>
        </TouchableOpacity>
        <DrawerAvatarButton />
      </View>

      <View style={s.searchWrap}>
        <Search size={15} color={C.textMuted} />
        <TextInput
          style={s.searchInput}
          placeholder="Search expense, project, or client..."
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
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[s.filterChip, active && s.filterChipActive]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[s.filterText, active && s.filterTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id}
        loading={loading}
        loadingText="Loading project expenses…"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchCosts(true);
        }}
        renderListItem={renderListItem}
        renderTileItem={renderTileItem}
        tableColumns={tableColumns}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'expense' : 'expenses'} • ₹${totalFilteredCost.toLocaleString('en-IN')}`}
        statusLabel="Expenses"
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <Wallet size={30} color={C.caramel} />
            <Text style={s.emptyTitle}>No Project Expenses</Text>
            <Text style={s.emptySub}>
              Add staff payouts, rent, or vendor expenses against any project.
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
    gap: 7,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catPill: {
    backgroundColor: C.caramelBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  catText: { fontFamily: 'Outfit-SemiBold', fontSize: 11, color: C.caramelText },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  amountVal: { fontFamily: 'Outfit-Bold', fontSize: 15.5, color: C.coralText },
  titleText: { fontFamily: 'Outfit-Bold', fontSize: 15, color: C.text },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub, flex: 1 },
  dateText: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  notesText: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textMuted },
  cardFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 8,
    marginTop: 4,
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
  tileIcons: { flexDirection: 'row', gap: 8 },
  tileTitle: { fontFamily: 'Outfit-Bold', fontSize: 13.5, color: C.text },
  tileSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub },
  tileDate: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textMuted },
  tileAmt: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.coralText, marginTop: 2 },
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
