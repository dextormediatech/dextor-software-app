import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Handshake } from 'lucide-react-native';
import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached, invalidateCache } from '@/utils/cache';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import { toast } from '@/components/ui/ToastProvider';
import DataView from '@/components/DataView';
import {
  ClientCard,
  ClientTile,
  getClientTableColumns,
} from '@/components/clients/ClientItems';
import ClientDetailModal from '@/components/clients/ClientDetailModal';

const FILTER_TABS = ['All', 'Active', 'Recurring', 'One-Time', 'Paused'];

export default function ClientsScreen() {
  const insets = useSafeAreaInsets();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('All');

  const [detailClient, setDetailClient] = useState(null);

  const fetchClients = useCallback(async (isRefresh = false) => {
    const cached = await getCached('clients');
    if (Array.isArray(cached) && !isRefresh) {
      setClients(cached);
      setLoading(false);
    }
    try {
      if (!isRefresh && !cached) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_CLIENTS);
      const data = await res.json();

      if (res.status === 404) {
        setClients([]);
        setCached('clients', []);
        return;
      }
      const list = data.success && Array.isArray(data.data) ? data.data : [];
      setClients(list);
      setCached('clients', list);
    } catch {
      if (!cached) toast.error('Connection Issue', 'Unable to fetch client directory right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchClients();
    }, [fetchClients])
  );

  const stats = useMemo(
    () => ({
      total: clients.length,
      activeCount: clients.filter((c) => c.isActive !== false).length,
      recurringCount: clients.filter((c) => c.isRecurringService).length,
    }),
    [clients]
  );

  const filtered = useMemo(() => {
    let list = clients;
    if (filterTab === 'Active') list = list.filter((c) => c.isActive !== false);
    else if (filterTab === 'Paused') list = list.filter((c) => c.isActive === false);
    else if (filterTab === 'Recurring') list = list.filter((c) => Boolean(c.isRecurringService));
    else if (filterTab === 'One-Time') list = list.filter((c) => !c.isRecurringService);

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.organizationName?.toLowerCase().includes(q) ||
          c.clientName?.toLowerCase().includes(q) ||
          c.clientService?.toLowerCase().includes(q) ||
          c.clientEmail?.toLowerCase().includes(q) ||
          c.clientPhone?.includes(q)
      );
    }
    return list;
  }, [clients, filterTab, search]);

  const openOnboardModal = () => {
    router.push('/clients/client-form');
  };

  const openEditModal = (client) => {
    router.push({
      pathname: '/clients/client-form',
      params: { id: client._id },
    });
  };

  const handleDeleteClient = (client) => {
    Alert.alert(
      'Remove Client',
      `Are you sure you want to delete ${client.organizationName}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await authFetch(ENDPOINTS.DELETE_CLIENT(client._id), {
                method: 'DELETE',
              });
              const data = await res.json();
              if (data.success) {
                setClients((prev) => prev.filter((c) => c._id !== client._id));
                toast.success('Removed', `${client.organizationName} has been deleted.`);
              } else {
                toast.error('Action Failed', data.message || 'Unable to delete client.');
              }
            } catch {
              toast.error('Error', 'Connection issue while deleting client.');
            }
          },
        },
      ]
    );
  };

  const hasFilter = Boolean(search) || filterTab !== 'All';

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <PageHeader
        navTitle="Clients"
        heading="Client Portfolio"
        subtitle="Onboard partners, track retainers & project engagements"
        actionLabel="Onboard Client"
        actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 5 }} />}
        onActionPress={openOnboardModal}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search organization, contact, service, or email…"
      >
        <View style={s.statsStrip}>
          <View style={s.statChip}>
            <Text style={s.statVal}>{stats.total}</Text>
            <Text style={s.statLabel}>Total</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statChip}>
            <Text style={[s.statVal, { color: C.emerald }]}>{stats.activeCount}</Text>
            <Text style={s.statLabel}>Active</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statChip}>
            <Text style={[s.statVal, { color: C.caramelText }]}>{stats.recurringCount}</Text>
            <Text style={s.statLabel}>Retainers</Text>
          </View>
        </View>
      </PageHeader>

      <View style={s.filterRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filterScroll}
        >
          {FILTER_TABS.map((tab) => {
            const active = filterTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[s.filterChip, active && s.filterChipActive]}
                onPress={() => setFilterTab(tab)}
                activeOpacity={0.75}
              >
                <Text style={[s.filterChipText, active && s.filterChipTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id || `${item.organizationName}-${item.clientPhone}`}
        defaultViewMode="list"
        loading={loading}
        loadingText="Loading client portfolio…"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchClients(true);
        }}
        bottomPadding={insets.bottom + 28}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'client' : 'clients'}${
          filterTab !== 'All' ? ` • ${filterTab}` : ''
        }`}
        statusLabel="Live Portfolio"
        onRowPress={setDetailClient}
        renderListItem={(item, index) => (
          <ClientCard
            item={item}
            index={index}
            onPress={setDetailClient}
            onEdit={openEditModal}
            onDelete={handleDeleteClient}
          />
        )}
        renderTileItem={(item, index) => (
          <ClientTile
            item={item}
            index={index}
            onPress={setDetailClient}
            onEdit={openEditModal}
            onDelete={handleDeleteClient}
          />
        )}
        tableColumns={getClientTableColumns({
          onEdit: openEditModal,
          onDelete: handleDeleteClient,
        })}
        ListEmptyComponent={
          <EmptyState
            icon={<Handshake size={28} color={C.caramelText} />}
            title={hasFilter ? 'No matching clients' : 'No clients onboarded yet'}
            message={
              hasFilter
                ? 'Try adjusting your search query or clearing active filters.'
                : 'Onboard your first client to start tracking services, retainers, and send a welcome email.'
            }
            actionLabel={hasFilter ? 'Reset Filters' : 'Onboard First Client'}
            actionVariant={hasFilter ? 'secondary' : 'primary'}
            actionIcon={
              hasFilter ? null : (
                <Plus size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 6 }} />
              )
            }
            onAction={
              hasFilter
                ? () => {
                    setSearch('');
                    setFilterTab('All');
                  }
                : openOnboardModal
            }
          />
        }
      />

      <ClientDetailModal
        client={detailClient}
        onClose={() => setDetailClient(null)}
        onEdit={openEditModal}
        onDelete={handleDeleteClient}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  statChip: { flex: 1, alignItems: 'center' },
  statVal: { fontFamily: 'Outfit-Bold', fontSize: 17, color: C.text },
  statLabel: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.textSub, marginTop: 1 },
  statDivider: { width: 1, height: 24, backgroundColor: C.border },
  filterRow: { marginBottom: 10 },
  filterScroll: { paddingHorizontal: 18, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  filterChipText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub },
  filterChipTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
});
