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
  Building2,
  User,
  Phone,
  Mail,
  Briefcase,
  Users2,
  UserCheck,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached, invalidateCache } from '@/utils/cache';
import { toast } from '@/components/ui/ToastProvider';
import DataView from '@/components/DataView';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';

const FILTERS = ['All', 'On hold', 'Client'];

export default function LeadsScreen() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');
  const [convertingId, setConvertingId] = useState(null);

  const fetchLeads = useCallback(async (isRefresh = false) => {
    const cached = await getCached('leads');
    if (Array.isArray(cached) && !isRefresh) {
      setLeads(cached);
      setLoading(false);
    }
    try {
      if (!isRefresh && !cached) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_LEADS);
      if (res.status === 404) {
        setLeads([]);
        setCached('leads', []);
        return;
      }
      const data = await res.json();
      const list = data.success && Array.isArray(data.data) ? data.data : [];
      setLeads(list);
      setCached('leads', list);
    } catch {
      if (!cached) toast.error('Connection Issue', 'Unable to fetch leads.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchLeads(leads.length > 0);
    }, [fetchLeads])
  );

  const filtered = useMemo(() => {
    if (filter === 'All') return leads;
    return leads.filter((l) => l.status === filter);
  }, [leads, filter]);

  const handleDelete = (item) => {
    Alert.alert('Delete Lead', `Delete lead for "${item.ownerName || item.organizationName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await authFetch(ENDPOINTS.DELETE_LEAD(item._id), {
              method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
              throw new Error(data.message || 'Delete failed');
            }
            setLeads((prev) => prev.filter((l) => l._id !== item._id));
            toast.success('Deleted', 'Lead removed.');
          } catch (err) {
            toast.error('Delete Failed', err.message || 'Could not delete lead.');
          }
        },
      },
    ]);
  };

  const handleConvertToClient = (item) => {
    const label = item.ownerName || item.organizationName || 'this lead';
    Alert.alert(
      'Convert to Client',
      `Convert "${label}" into a client?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Convert',
          onPress: async () => {
            try {
              setConvertingId(item._id);
              const res = await authFetch(ENDPOINTS.CONVERT_LEAD(item._id), {
                method: 'POST',
              });
              const data = await res.json();
              if (!res.ok || !data.success) {
                throw new Error(data.message || 'Conversion failed');
              }
              setLeads((prev) =>
                prev.map((l) => (l._id === item._id ? { ...l, status: 'Client' } : l))
              );
              await Promise.all([invalidateCache('clients'), invalidateCache('leads')]);
              toast.success(
                'Converted to Client',
                data.data?.alreadyExisted
                  ? `${label} was already a client; lead marked as Client.`
                  : `${label} has been added to Clients!`
              );
            } catch (err) {
              toast.error('Conversion Failed', err.message || 'Could not convert lead.');
            } finally {
              setConvertingId(null);
            }
          },
        },
      ]
    );
  };

  const getServicesList = (item) => {
    if (Array.isArray(item.interestedServices) && item.interestedServices.length > 0) {
      return item.interestedServices;
    }
    return item.interestedService ? [item.interestedService] : [];
  };

  const renderListItem = (item) => {
    const isClient = item.status === 'Client';
    const servicesList = getServicesList(item);

    return (
      <View style={s.card}>
        <View style={s.cardHeader}>
          <View style={s.orgRow}>
            <User size={16} color={C.caramelText} />
            <Text style={s.orgName} numberOfLines={1}>
              {item.ownerName || item.organizationName}
            </Text>
          </View>
          <View
            style={[
              s.statusPill,
              { backgroundColor: isClient ? '#DCFCE7' : C.coralBg },
            ]}
          >
            <Text
              style={[
                s.statusText,
                { color: isClient ? '#15803D' : C.coralText },
              ]}
            >
              {item.status || 'On hold'}
            </Text>
          </View>
        </View>

        {item.organizationName ? (
          <View style={s.infoRow}>
            <Building2 size={13} color={C.textSub} />
            <Text style={s.infoText}>{item.organizationName}</Text>
          </View>
        ) : null}

        <View style={s.infoRow}>
          <Phone size={13} color={C.textSub} />
          <Text style={s.infoText}>{item.phone}</Text>
        </View>

        {item.email ? (
          <View style={s.infoRow}>
            <Mail size={13} color={C.textSub} />
            <Text style={s.infoText}>{item.email}</Text>
          </View>
        ) : null}

        {servicesList.length > 0 ? (
          <View style={s.servicesWrap}>
            {servicesList.map((svc) => (
              <View key={svc} style={s.servicePill}>
                <Briefcase size={11} color={C.caramelText} />
                <Text style={s.serviceText}>{svc}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={s.actions}>
          <TouchableOpacity
            style={[s.convertBtn, isClient && s.convertBtnDone]}
            onPress={() => handleConvertToClient(item)}
            disabled={convertingId === item._id}
            activeOpacity={0.8}
          >
            <UserCheck size={14} color={isClient ? '#15803D' : C.caramelText} />
            <Text
              style={[
                s.convertBtnText,
                isClient && s.convertBtnTextDone,
              ]}
              numberOfLines={1}
            >
              {convertingId === item._id
                ? 'Converting...'
                : isClient
                ? 'Converted'
                : 'Convert to Client'}
            </Text>
          </TouchableOpacity>

          <View style={s.secondaryActions}>
            <TouchableOpacity
              style={s.secondaryBtn}
              onPress={() =>
                router.push({
                  pathname: '/leads/lead-form',
                  params: { id: item._id },
                })
              }
              activeOpacity={0.75}
            >
              <Pencil size={13} color={C.text} />
              <Text style={s.actionText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.secondaryBtn, s.deleteActionBtn]}
              onPress={() => handleDelete(item)}
              activeOpacity={0.75}
            >
              <Trash2 size={13} color={C.danger} />
              <Text style={[s.actionText, { color: C.danger }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderTileItem = (item) => {
    const isClient = item.status === 'Client';
    const servicesList = getServicesList(item);

    return (
      <View style={s.tileCard}>
        <View style={s.tileTop}>
          <View
            style={[
              s.statusPill,
              { backgroundColor: isClient ? '#DCFCE7' : C.coralBg },
            ]}
          >
            <Text
              style={[
                s.statusText,
                { color: isClient ? '#15803D' : C.coralText, fontSize: 10 },
              ]}
            >
              {item.status || 'On hold'}
            </Text>
          </View>
          <View style={s.tileIcons}>
            <TouchableOpacity
              hitSlop={6}
              onPress={() =>
                router.push({
                  pathname: '/leads/lead-form',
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

        <Text style={s.tileTitle} numberOfLines={2}>
          {item.ownerName || item.organizationName}
        </Text>
        {item.organizationName ? (
          <Text style={s.tileSub} numberOfLines={1}>
            {item.organizationName}
          </Text>
        ) : null}
        <Text style={s.tilePhone} numberOfLines={1}>
          {item.phone}
        </Text>

        {servicesList.length > 0 ? (
          <Text style={s.tileServices} numberOfLines={2}>
            {servicesList.join(' • ')}
          </Text>
        ) : null}

        <TouchableOpacity
          style={[s.tileConvertBtn, isClient && s.convertBtnDone]}
          onPress={() => handleConvertToClient(item)}
          disabled={convertingId === item._id}
          activeOpacity={0.8}
        >
          <UserCheck size={12} color={isClient ? '#15803D' : C.caramelText} />
          <Text
            style={[
              s.tileConvertBtnText,
              isClient && s.convertBtnTextDone,
            ]}
            numberOfLines={1}
          >
            {convertingId === item._id
              ? 'Converting...'
              : isClient
              ? 'Converted'
              : 'Convert to Client'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const tableColumns = [
    {
      key: 'organization',
      title: 'Organization',
      width: 150,
      render: (item) => (
        <Text style={s.tableBold} numberOfLines={1}>
          {item.organizationName}
        </Text>
      ),
    },
    {
      key: 'owner',
      title: 'Owner',
      width: 120,
      render: (item) => (
        <Text style={s.tableText} numberOfLines={1}>
          {item.ownerName}
        </Text>
      ),
    },
    {
      key: 'phone',
      title: 'Phone',
      width: 120,
      render: (item) => (
        <Text style={s.tableText} numberOfLines={1}>
          {item.phone}
        </Text>
      ),
    },
    {
      key: 'services',
      title: 'Services',
      width: 170,
      render: (item) => (
        <Text style={s.tableSub} numberOfLines={2}>
          {getServicesList(item).join(', ') || '—'}
        </Text>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      width: 90,
      align: 'center',
      render: (item) => {
        const isClient = item.status === 'Client';
        return (
          <View
            style={[
              s.statusPill,
              { backgroundColor: isClient ? '#DCFCE7' : C.coralBg },
            ]}
          >
            <Text
              style={[
                s.statusText,
                { color: isClient ? '#15803D' : C.coralText, fontSize: 10.5 },
              ]}
            >
              {item.status || 'On hold'}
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
                pathname: '/leads/lead-form',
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
          <Text style={s.headerTitle}>Leads Management</Text>
          <Text style={s.headerSub}>Interested organizations &amp; prospects</Text>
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
          onPress={() => router.push('/leads/lead-form')}
          activeOpacity={0.85}
        >
          <Plus size={14} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={s.addBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id}
        loading={loading && leads.length === 0}
        loadingText="Loading leads..."
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchLeads(true);
        }}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'Lead' : 'Leads'}`}
        statusLabel={filter}
        defaultViewMode="list"
        renderListItem={renderListItem}
        renderTileItem={renderTileItem}
        tableColumns={tableColumns}
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <Users2 size={34} color={C.caramelText} />
            <Text style={s.emptyTitle}>No leads found</Text>
            <Text style={s.emptySub}>
              Add prospective organizations interested in Dextor MediaTech services.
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
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    gap: 7,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  orgRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  orgName: { fontFamily: 'Outfit-Bold', fontSize: 15.5, color: C.text, flex: 1 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontFamily: 'Outfit-Bold', fontSize: 11 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  infoText: { fontFamily: 'Outfit-Regular', fontSize: 13, color: C.textSub },
  servicesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  servicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: C.caramelBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 2,
  },
  serviceText: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.caramelText },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  convertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramel,
  },
  convertBtnDone: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  convertBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.caramelText,
  },
  convertBtnTextDone: {
    color: '#15803D',
  },
  secondaryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  deleteActionBtn: {
    backgroundColor: C.dangerBg || '#FEE2E2',
    borderColor: '#FECACA',
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.text },
  tileConvertBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramel,
  },
  tileConvertBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11.5,
    color: C.caramelText,
  },

  // Tile styles
  tileCard: {
    backgroundColor: C.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    gap: 5,
  },
  tileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  tileIcons: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  tileTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 14,
    color: C.text,
  },
  tileSub: {
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
    color: C.textSub,
  },
  tilePhone: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textMuted,
  },
  tileServices: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10.5,
    color: C.caramelText,
    marginTop: 3,
  },

  // Table styles
  tableBold: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },
  tableText: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.text },
  tableSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub },
  tableActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
