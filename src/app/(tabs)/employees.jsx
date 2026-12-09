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
import { useRouter, useFocusEffect } from 'expo-router';
import { UserPlus, Users } from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import { toast } from '@/components/ui/ToastProvider';
import DataView from '@/components/DataView';
import {
  EmployeeCard,
  EmployeeTile,
  getEmployeeTableColumns,
} from '@/components/employees/EmployeeItems';

const DEPARTMENTS = ['Software Development', 'Digital Marketing'];

export default function EmployeesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('All');

  const fetchEmployees = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_USERS);
      const data = await res.json();

      if (res.status === 404) {
        setEmployees([]);
        return;
      }
      setEmployees(data.success && Array.isArray(data.data) ? data.data : []);
    } catch {
      toast.error('Connection Issue', 'Unable to fetch team members right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchEmployees(employees.length > 0);
    }, [fetchEmployees])
  );

  const filtered = useMemo(() => {
    let list = employees;
    if (filterDept !== 'All') {
      list = list.filter((e) => e.department === filterDept);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.name?.toLowerCase().includes(q) ||
          e.username?.toLowerCase().includes(q) ||
          e.phoneNumber?.includes(q)
      );
    }
    return list;
  }, [employees, filterDept, search]);

  const handleOpenDetail = (emp) => {
    router.push({
      pathname: '/employees/employee-detail',
      params: { id: emp._id },
    });
  };

  const handleOpenAdd = () => {
    router.push('/employees/employee-form');
  };

  const handleOpenEdit = (emp) => {
    router.push({
      pathname: '/employees/employee-form',
      params: { employeeData: JSON.stringify(emp) },
    });
  };

  const handleDeleteEmployee = (employee) => {
    Alert.alert(
      'Delete Team Member',
      `Are you sure you want to remove ${employee.name} (@${employee.username})? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await authFetch(ENDPOINTS.DELETE_USER(employee._id), {
                method: 'DELETE',
              });
              const data = await res.json();
              if (data.success) {
                setEmployees((prev) => prev.filter((e) => e._id !== employee._id));
                toast.success('Deleted', `${employee.name} has been removed.`);
              } else {
                toast.error('Action Failed', data.message || 'Unable to delete employee.');
              }
            } catch {
              toast.error('Error', 'Connection issue while deleting employee.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <PageHeader
        navTitle="Employees"
        heading="Team Directory"
        subtitle="Manage agency personnel, roles & system access"
        actionLabel="Add Member"
        actionIcon={<UserPlus size={14} color="#FFFFFF" strokeWidth={2.2} style={{ marginRight: 6 }} />}
        onActionPress={handleOpenAdd}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search team by name, handle, or phone…"
      />

      <View style={s.filterRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filterScroll}
        >
          {['All', ...DEPARTMENTS].map((dept) => {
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

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id || item.username}
        defaultViewMode="list"
        loading={loading}
        loadingText="Loading team directory…"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchEmployees(true);
        }}
        bottomPadding={insets.bottom + 28}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'member' : 'members'}${filterDept !== 'All' ? ` in ${filterDept}` : ''
          }`}
        statusLabel="Active Directory"
        renderListItem={(item, index) => (
          <EmployeeCard
            item={item}
            index={index}
            onPress={handleOpenDetail}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteEmployee}
          />
        )}
        renderTileItem={(item, index) => (
          <EmployeeTile
            item={item}
            index={index}
            onPress={handleOpenDetail}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteEmployee}
          />
        )}
        onRowPress={handleOpenDetail}
        tableColumns={getEmployeeTableColumns({
          onEdit: handleOpenEdit,
          onDelete: handleDeleteEmployee,
        })}
        ListEmptyComponent={
          <EmptyState
            icon={<Users size={28} color={C.caramelText} />}
            title="No members found"
            message={
              search
                ? `No team members matching "${search}". Try adjusting your query.`
                : 'No personnel enrolled in this department yet.'
            }
            actionLabel={search ? 'Clear Search' : undefined}
            onAction={search ? () => setSearch('') : undefined}
          />
        }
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
