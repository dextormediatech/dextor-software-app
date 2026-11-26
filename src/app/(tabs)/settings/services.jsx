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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, HandHelping } from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import { toast } from '@/components/ui/ToastProvider';
import DataView from '@/components/DataView';
import {
  ServiceCard,
  ServiceTile,
  getServiceTableColumns,
} from '@/components/services/ServiceItems';
import ServiceDetailModal from '@/components/services/ServiceDetailModal';
import ServiceFormModal from '@/components/services/ServiceFormModal';

export default function ServiceScreen() {
  const insets = useSafeAreaInsets();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [detailService, setDetailService] = useState(null);

  const fetchServices = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_SERVICES);
      const data = await res.json();

      if (res.status === 404) {
        setServices([]);
        return;
      }
      setServices(data.success && Array.isArray(data.data) ? data.data : []);
    } catch {
      toast.error('Connection Issue', 'Unable to fetch services right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const departments = useMemo(() => {
    const unique = Array.from(
      new Set(services.map((s) => s.department?.trim()).filter(Boolean))
    );
    return ['All', ...unique];
  }, [services]);

  const filtered = useMemo(() => {
    let list = services;
    if (filterDept !== 'All') {
      list = list.filter((s) => s.department === filterDept);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.department?.toLowerCase().includes(q) ||
          s.terms?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [services, filterDept, search]);

  const openAddModal = () => {
    setEditingService(null);
    setFormOpen(true);
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setFormOpen(true);
  };

  const handleDeleteService = (service) => {
    Alert.alert(
      'Delete Service',
      `Are you sure you want to remove "${service.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await authFetch(ENDPOINTS.DELETE_SERVICE(service._id), {
                method: 'DELETE',
              });
              const data = await res.json();
              if (data.success) {
                setServices((prev) => prev.filter((s) => s._id !== service._id));
                toast.success('Deleted', `${service.name} has been removed.`);
              } else {
                toast.error('Action Failed', data.message || 'Unable to delete service.');
              }
            } catch {
              toast.error('Error', 'Connection issue while deleting service.');
            }
          },
        },
      ]
    );
  };

  const hasFilter = Boolean(search) || filterDept !== 'All';

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <PageHeader
        navTitle="Services"
        heading="Service Catalog"
        subtitle="Manage agency offerings, departments & standard terms"
        actionLabel="Add Service"
        actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 5 }} />}
        onActionPress={openAddModal}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search services, departments, or terms…"
      />

      {departments.length > 1 ? (
        <View style={s.filterRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.filterScroll}
          >
            {departments.map((dept) => {
              const active = filterDept === dept;
              return (
                <TouchableOpacity
                  key={dept}
                  style={[s.filterChip, active && s.filterChipActive]}
                  onPress={() => setFilterDept(dept)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.filterChipText, active && s.filterChipTextActive]}>
                    {dept}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id || item.name}
        defaultViewMode="list"
        loading={loading}
        loadingText="Loading service catalog…"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchServices(true);
        }}
        bottomPadding={insets.bottom + 28}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'service' : 'services'}${
          filterDept !== 'All' ? ` • ${filterDept}` : ''
        }`}
        statusLabel="Active Catalog"
        onRowPress={setDetailService}
        renderListItem={(item, index) => (
          <ServiceCard
            item={item}
            index={index}
            onPress={setDetailService}
            onEdit={openEditModal}
            onDelete={handleDeleteService}
          />
        )}
        renderTileItem={(item, index) => (
          <ServiceTile
            item={item}
            index={index}
            onPress={setDetailService}
            onEdit={openEditModal}
            onDelete={handleDeleteService}
          />
        )}
        tableColumns={getServiceTableColumns({
          onEdit: openEditModal,
          onDelete: handleDeleteService,
        })}
        ListEmptyComponent={
          <EmptyState
            icon={<HandHelping size={28} color={C.caramelText} />}
            title={hasFilter ? 'No matching services' : 'No services added yet'}
            message={
              hasFilter
                ? 'Try adjusting your search query or clearing department filters.'
                : 'Add your first agency service with its department and standard terms.'
            }
            actionLabel={hasFilter ? 'Reset Filters' : 'Add First Service'}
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
                    setFilterDept('All');
                  }
                : openAddModal
            }
          />
        }
      />

      <ServiceFormModal
        visible={formOpen}
        editingService={editingService}
        onClose={() => setFormOpen(false)}
        onSaved={() => fetchServices(true)}
      />

      <ServiceDetailModal
        service={detailService}
        onClose={() => setDetailService(null)}
        onEdit={openEditModal}
        onDelete={handleDeleteService}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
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


const style = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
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