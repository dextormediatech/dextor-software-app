import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getUser } from '@/utils/storage';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Building2,
  User,
  Clock,
  Briefcase,
  FolderKanban,
  Search,
  IndianRupee,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached } from '@/utils/cache';
import { toast } from '@/components/ui/ToastProvider';
import DataView from '@/components/DataView';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';

const STATUS_FILTERS = ['All', 'In process', 'On hold', 'Completed'];

const STATUS_STYLES = {
  'In process': { bg: '#DBEAFE', text: '#1D4ED8' },
  'On hold': { bg: '#FEF3C7', text: '#B45309' },
  Completed: { bg: '#DCFCE7', text: '#15803D' },
};

const PAYMENT_STYLES = {
  Unpaid: { bg: '#FEE2E2', text: '#B91C1C' },
  Partial: { bg: '#FEF3C7', text: '#B45309' },
  Paid: { bg: '#DCFCE7', text: '#15803D' },
};

export default function ProjectsScreen() {
  const [projects, setProjects] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const fetchProjects = useCallback(async (isRefresh = false) => {
    try {
      const user = await getUser();
      if (user) setCurrentUser(user);
    } catch {}
    const cached = await getCached('projects');
    if (Array.isArray(cached) && !isRefresh) {
      setProjects(cached);
      setLoading(false);
    }
    try {
      if (!isRefresh && !cached) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_PROJECTS);
      if (res.status === 404) {
        setProjects([]);
        setCached('projects', []);
        return;
      }
      const data = await res.json();
      const list = data.success && Array.isArray(data.data) ? data.data : [];
      setProjects(list);
      setCached('projects', list);
    } catch {
      if (!cached) toast.error('Connection Issue', 'Unable to fetch projects.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProjects(projects.length > 0);
    }, [fetchProjects])
  );

  const isCompletedProject = (p) =>
    p?.status === 'Completed' && Number(p?.completionPercentage) === 100;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      let matchesFilter = true;
      if (filter === 'Completed') {
        matchesFilter = isCompletedProject(p);
      } else if (filter === 'In process') {
        matchesFilter =
          p.status === 'In process' ||
          (p.status === 'Completed' && !isCompletedProject(p));
      } else if (filter !== 'All') {
        matchesFilter = p.status === filter;
      }
      const matchesSearch =
        !q ||
        (p.projectTitle || '').toLowerCase().includes(q) ||
        (p.service || '').toLowerCase().includes(q) ||
        (p.clientDetails?.organizationName || '').toLowerCase().includes(q) ||
        (p.clientDetails?.clientName || '').toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [projects, filter, search]);

  const handleDelete = (item) => {
    Alert.alert('Delete Project', `Delete "${item.projectTitle}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await authFetch(ENDPOINTS.DELETE_PROJECT(item._id), {
              method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
              throw new Error(data.message || 'Delete failed');
            }
            setProjects((prev) => prev.filter((p) => p._id !== item._id));
            toast.success('Deleted', 'Project removed.');
          } catch (err) {
            toast.error('Delete Failed', err.message || 'Could not delete project.');
          }
        },
      },
    ]);
  };

  const isStaff = currentUser?.role === 'staff';
  const isProjectBasedStaff = isStaff && currentUser?.salaryType === 'project_based';

  const openDetail = (item) => {
    router.push({
      pathname: '/projects/project-detail',
      params: { id: item._id },
    });
  };

  const renderListItem = (item) => {
    const displayStatus =
      item.status === 'Completed' && Number(item.completionPercentage) < 100
        ? 'In process'
        : item.status;
    const stStyle = STATUS_STYLES[displayStatus] || STATUS_STYLES['In process'];
    const payStyle = PAYMENT_STYLES[item.paymentStatus] || PAYMENT_STYLES.Unpaid;
    const totalAmt = Number(item.amount) || 0;
    const paidAmt = Number(item.paymentAmount) || 0;
    const staffPayout = Number(item.staffAmount) || 0;
    const completionPct = Number(item.completionPercentage) || 0;
    const orgName =
      item.organizationName || item.clientDetails?.organizationName || 'Client';

    return (
      <TouchableOpacity
        style={s.card}
        onPress={() => openDetail(item)}
        activeOpacity={0.85}
      >
        <View style={s.cardTop}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={s.projectTitle}>{item.projectTitle}</Text>
            <View style={s.metaLine}>
              <Building2 size={12} color={C.caramelText} />
              <Text style={s.orgName} numberOfLines={1}>
                {orgName}
              </Text>
              <Text style={s.dot}>•</Text>
              <User size={12} color={C.textSub} />
              <Text style={s.clientName} numberOfLines={1}>
                {item.clientDetails?.clientName || ''}
              </Text>
            </View>
          </View>

          <View style={[s.statusBadge, { backgroundColor: stStyle.bg }]}>
            <Text style={[s.statusText, { color: stStyle.text }]}>{displayStatus}</Text>
          </View>
        </View>

        {item.projectDescription ? (
          <Text style={s.descText} numberOfLines={2}>
            {item.projectDescription}
          </Text>
        ) : null}

        <View style={s.chipsRow}>
          <View style={s.infoChip}>
            <Briefcase size={12} color={C.caramelText} />
            <Text style={s.infoChipText}>{item.service}</Text>
          </View>
          <View style={s.infoChip}>
            <Clock size={12} color={C.textSub} />
            <Text style={s.infoChipText}>{item.timeline}</Text>
          </View>
          {item.assignedUserDetails?.name ? (
            <View style={s.infoChip}>
              <User size={12} color={C.caramelText} />
              <Text style={s.infoChipText}>{item.assignedUserDetails.name}</Text>
            </View>
          ) : null}
        </View>

        {/* Completion Progress Bar */}
        <View style={{ marginBottom: 10 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 4,
            }}
          >
            <Text style={{ fontFamily: 'Outfit-Medium', fontSize: 11.5, color: C.textSub }}>
              Completion
            </Text>
            <Text style={{ fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.caramelText }}>
              {completionPct}%
            </Text>
          </View>
          <View
            style={{
              height: 6,
              borderRadius: 4,
              backgroundColor: C.borderLight || C.border,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${completionPct}%`,
                height: '100%',
                backgroundColor: C.caramel,
                borderRadius: 4,
              }}
            />
          </View>
        </View>

        <View style={s.paymentBox}>
          {isProjectBasedStaff ? (
            <View style={s.paymentLeft}>
              <Text style={{ fontFamily: 'Outfit-Medium', fontSize: 11, color: C.textSub }}>
                Your Payout
              </Text>
              <View style={s.amountRow}>
                <IndianRupee size={14} color={C.text} strokeWidth={2.2} />
                <Text style={s.amountVal}>{staffPayout.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          ) : (
            <>
              <View style={s.paymentLeft}>
                <View style={s.amountRow}>
                  <IndianRupee size={14} color={C.text} strokeWidth={2.2} />
                  <Text style={s.amountVal}>{totalAmt.toLocaleString('en-IN')}</Text>
                </View>
                {item.paymentStatus !== 'Unpaid' ? (
                  <Text style={s.paidSub}>
                    Paid: ₹{paidAmt.toLocaleString('en-IN')}
                    {item.paymentStatus === 'Partial'
                      ? ` • Bal: ₹${Math.max(0, totalAmt - paidAmt).toLocaleString('en-IN')}`
                      : ''}
                  </Text>
                ) : (
                  <Text style={s.paidSub}>No payment received yet</Text>
                )}
              </View>

              <View style={[s.statusBadge, { backgroundColor: payStyle.bg }]}>
                <Text style={[s.statusText, { color: payStyle.text }]}>
                  {item.paymentStatus}
                </Text>
              </View>
            </>
          )}
        </View>

        {!isStaff && (
          <View style={s.cardFooter}>
            <TouchableOpacity
              style={s.actionBtn}
              onPress={() =>
                router.push({
                  pathname: '/projects/project-form',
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
        )}
      </TouchableOpacity>
    );
  };

  const renderTileItem = (item) => {
    const displayStatus =
      item.status === 'Completed' && Number(item.completionPercentage) < 100
        ? 'In process'
        : item.status;
    const stStyle = STATUS_STYLES[displayStatus] || STATUS_STYLES['In process'];
    const payStyle = PAYMENT_STYLES[item.paymentStatus] || PAYMENT_STYLES.Unpaid;
    const totalAmt = Number(item.amount) || 0;
    const staffPayout = Number(item.staffAmount) || 0;
    const orgName =
      item.organizationName || item.clientDetails?.organizationName || 'Client';

    return (
      <TouchableOpacity
        style={s.tileCard}
        onPress={() => openDetail(item)}
        activeOpacity={0.85}
      >
        <View style={s.tileTop}>
          <View style={[s.statusBadge, { backgroundColor: stStyle.bg }]}>
            <Text style={[s.statusText, { color: stStyle.text, fontSize: 10 }]}>
              {displayStatus}
            </Text>
          </View>
          {!isStaff && (
            <View style={s.tileIcons}>
              <TouchableOpacity
                hitSlop={6}
                onPress={() =>
                  router.push({
                    pathname: '/projects/project-form',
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
          )}
        </View>

        <Text style={s.tileTitle} numberOfLines={2}>
          {item.projectTitle}
        </Text>
        <Text style={s.tileOrg} numberOfLines={1}>
          {orgName}
        </Text>
        <Text style={s.tileSvc} numberOfLines={1}>
          {item.service} • {Number(item.completionPercentage) || 0}%
        </Text>

        <View style={s.tileBottom}>
          <Text style={s.tileAmt}>
            ₹{(isProjectBasedStaff ? staffPayout : totalAmt).toLocaleString('en-IN')}
          </Text>
          {!isProjectBasedStaff && (
            <View style={[s.statusBadge, { backgroundColor: payStyle.bg }]}>
              <Text style={[s.statusText, { color: payStyle.text, fontSize: 10 }]}>
                {item.paymentStatus}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const tableColumns = [
    {
      key: 'project',
      title: 'Project',
      width: 155,
      render: (item) => (
        <Text style={s.tableBold} numberOfLines={2}>
          {item.projectTitle}
        </Text>
      ),
    },
    {
      key: 'client',
      title: 'Client',
      width: 140,
      render: (item) => (
        <View>
          <Text style={s.tableBold} numberOfLines={1}>
            {item.clientDetails?.organizationName || '—'}
          </Text>
          <Text style={s.tableSub} numberOfLines={1}>
            {item.clientDetails?.clientName || ''}
          </Text>
        </View>
      ),
    },
    {
      key: 'service',
      title: 'Service',
      width: 145,
      render: (item) => (
        <Text style={s.tableSub} numberOfLines={2}>
          {item.service}
        </Text>
      ),
    },
    {
      key: 'timeline',
      title: 'Timeline',
      width: 110,
      render: (item) => (
        <Text style={s.tableText} numberOfLines={1}>
          {item.timeline}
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
          ₹{(Number(item.amount) || 0).toLocaleString('en-IN')}
        </Text>
      ),
    },
    {
      key: 'paid',
      title: 'Paid',
      width: 100,
      align: 'right',
      render: (item) => (
        <Text style={s.tableText}>
          ₹{(Number(item.paymentAmount) || 0).toLocaleString('en-IN')}
        </Text>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      width: 100,
      align: 'center',
      render: (item) => {
        const stStyle = STATUS_STYLES[item.status] || STATUS_STYLES['In process'];
        return (
          <View style={[s.statusBadge, { backgroundColor: stStyle.bg }]}>
            <Text style={[s.statusText, { color: stStyle.text, fontSize: 10.5 }]}>
              {item.status}
            </Text>
          </View>
        );
      },
    },
    {
      key: 'paymentStatus',
      title: 'Payment',
      width: 90,
      align: 'center',
      render: (item) => {
        const payStyle = PAYMENT_STYLES[item.paymentStatus] || PAYMENT_STYLES.Unpaid;
        return (
          <View style={[s.statusBadge, { backgroundColor: payStyle.bg }]}>
            <Text style={[s.statusText, { color: payStyle.text, fontSize: 10.5 }]}>
              {item.paymentStatus}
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
                pathname: '/projects/project-form',
                params: { id: item._id },
              })
            }
          >
            <Pencil size={14} color={C.text} />
          </TouchableOpacity>
          <TouchableOpacity hitSlop={6} onPress={() => handleDelete(item)}>
            <Trash2 size={14} color={C.coralText} />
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
          <Text style={s.headerTitle}>Projects</Text>
          <Text style={s.headerSub}>Client projects, timelines &amp; payment tracking</Text>
        </View>
        <DrawerAvatarButton />
      </View>

      {/* Search Bar & New Button */}
      <View style={s.sectionBar}>
        <View style={s.searchWrap}>
          <Search size={15} color={C.textMuted} />
          <TextInput
            style={s.searchInput}
            placeholder="Search by project, client or service..."
            placeholderTextColor={C.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <TouchableOpacity
          style={s.addBtn}
          onPress={() => router.push('/projects/project-form')}
          activeOpacity={0.85}
        >
          <Plus size={14} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={s.addBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      {/* Status Filters */}
      <View style={s.filterRow}>
        {STATUS_FILTERS.map((f) => {
          const active = filter === f;
          return (
            <TouchableOpacity
              key={f}
              style={[s.filterChip, active && s.filterChipActive]}
              onPress={() => setFilter(f)}
              activeOpacity={0.8}
            >
              <Text style={[s.filterText, active && s.filterTextActive]}>{f}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id}
        loading={loading && projects.length === 0}
        loadingText="Loading projects..."
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchProjects(true);
        }}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'Project' : 'Projects'}`}
        statusLabel={filter}
        defaultViewMode="list"
        renderListItem={renderListItem}
        renderTileItem={renderTileItem}
        tableColumns={tableColumns}
        ListEmptyComponent={
          <View style={s.emptyCard}>
            <FolderKanban size={30} color={C.textMuted} />
            <Text style={s.emptyTitle}>
              {filter === 'All' ? 'No projects added yet' : `No "${filter}" projects`}
            </Text>
            <Text style={s.emptySub}>
              Create a project linked to any onboarded client to track scope, timeline, and payments.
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.caramel,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  sectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 18,
    marginTop: 12,
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.text,
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: {
    backgroundColor: C.text,
    borderColor: C.text,
  },
  filterText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 12.5,
    color: C.textSub,
  },
  filterTextActive: {
    color: '#FFFFFF',
    fontFamily: 'Outfit-SemiBold',
  },
  emptyCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  emptyTitle: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 15,
    color: C.text,
    marginTop: 4,
  },
  emptySub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.textSub,
    textAlign: 'center',
    lineHeight: 18,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 15,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  projectTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15.5,
    color: C.text,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  orgName: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.caramelText,
    maxWidth: 150,
  },
  dot: {
    color: C.textMuted,
    fontSize: 12,
  },
  clientName: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textSub,
    maxWidth: 120,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
  },
  descText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.textSub,
    lineHeight: 18,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  infoChipText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11.5,
    color: C.text,
  },
  paymentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.inputBg,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  paymentLeft: {
    gap: 2,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  amountVal: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15.5,
    color: C.text,
  },
  paidSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textSub,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
  },
  deleteBtn: {
    backgroundColor: C.coralBg,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  actionBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12,
    color: C.text,
  },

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
  tileTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 13.5,
    color: C.text,
  },
  tileOrg: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11.5,
    color: C.caramelText,
  },
  tileSvc: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11,
    color: C.textSub,
  },
  tileBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  tileAmt: {
    fontFamily: 'Outfit-Bold',
    fontSize: 13.5,
    color: C.text,
  },

  // Table styles
  tableBold: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },
  tableText: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.text },
  tableSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub },
  tableActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
