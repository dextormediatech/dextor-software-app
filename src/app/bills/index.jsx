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
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Receipt,
  FolderKanban,
  Store,
  Search,
  Calendar,
} from 'lucide-react-native';

import { C, formatDisplayDate } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached } from '@/utils/cache';
import { toast } from '@/components/ui/ToastProvider';
import DataView from '@/components/DataView';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';

export default function BillsScreen() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const fetchBills = useCallback(async (isRefresh = false) => {
    const cached = await getCached('bills');
    if (Array.isArray(cached) && !isRefresh) {
      setBills(cached);
      setLoading(false);
    }
    try {
      if (!isRefresh && !cached) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_BILLS);
      if (res.status === 404) {
        setBills([]);
        setCached('bills', []);
        return;
      }
      const data = await res.json();
      const list = data.success && Array.isArray(data.data) ? data.data : [];
      setBills(list);
      setCached('bills', list);
    } catch {
      if (!cached) toast.error('Connection Issue', 'Unable to fetch bills.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchBills(bills.length > 0);
    }, [fetchBills])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bills;
    return bills.filter(
      (b) =>
        (b.billNumber || '').toLowerCase().includes(q) ||
        (b.billSubject || '').toLowerCase().includes(q) ||
        (b.vendorName || '').toLowerCase().includes(q) ||
        (b.projectDetails?.projectTitle || '').toLowerCase().includes(q) ||
        (b.projectDetails?.clientOrganization || '').toLowerCase().includes(q)
    );
  }, [bills, search]);

  const handleDelete = (item) => {
    Alert.alert('Delete Bill', `Delete "${item.billNumber} - ${item.billSubject}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await authFetch(ENDPOINTS.DELETE_BILL(item._id), {
              method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
              throw new Error(data.message || 'Delete failed');
            }
            setBills((prev) => prev.filter((b) => b._id !== item._id));
            toast.success('Deleted', 'Bill removed.');
          } catch (err) {
            toast.error('Delete Failed', err.message || 'Could not delete bill.');
          }
        },
      },
    ]);
  };

  const renderListItem = (item) => {
    const billAmt = Number(item.billAmount) || 0;
    const inhouse = Number(item.inhousePrice) || 0;
    const selling = Number(item.sellingPrice) || 0;
    const margin = selling - inhouse;

    return (
      <View style={s.card}>
        <View style={s.cardTop}>
          <View style={s.billNoPill}>
            <Text style={s.billNoText}>{item.billNumber}</Text>
          </View>
          <View
            style={[
              s.marginPill,
              { backgroundColor: margin >= 0 ? '#DCFCE7' : '#FEE2E2' },
            ]}
          >
            <Text
              style={[
                s.marginText,
                { color: margin >= 0 ? '#15803D' : '#B91C1C' },
              ]}
            >
              {margin >= 0 ? '+' : ''}₹{margin.toLocaleString('en-IN')} margin
            </Text>
          </View>
        </View>

        <Text style={s.subjectText}>{item.billSubject}</Text>

        <View style={s.metaLine}>
          <Store size={13} color={C.caramelText} />
          <Text style={s.vendorText} numberOfLines={1}>
            {item.vendorName}
          </Text>
        </View>

        <View style={s.metaLine}>
          <FolderKanban size={13} color={C.textSub} />
          <Text style={s.projectText} numberOfLines={1}>
            {item.projectDetails?.projectTitle || 'Project'}
            {item.projectDetails?.clientOrganization
              ? ` (${item.projectDetails.clientOrganization})`
              : ''}
          </Text>
        </View>

        {item.timelinePeriod && item.timelinePeriod !== 'One-Time' && item.timelineStart && item.timelineEnd ? (
          <View style={s.metaLine}>
            <Calendar size={13} color={C.caramelText} />
            <Text style={s.projectText} numberOfLines={1}>
              {item.timelinePeriod}: {formatDisplayDate(item.timelineStart)} →{' '}
              {formatDisplayDate(item.timelineEnd)}
            </Text>
          </View>
        ) : null}

        <View style={s.priceRow}>
          <View style={s.priceCell}>
            <Text style={s.priceLabel}>Bill Amt</Text>
            <Text style={s.priceVal}>₹{billAmt.toLocaleString('en-IN')}</Text>
          </View>
          <View style={s.priceCell}>
            <Text style={s.priceLabel}>Inhouse</Text>
            <Text style={s.priceVal}>₹{inhouse.toLocaleString('en-IN')}</Text>
          </View>
          <View style={s.priceCell}>
            <Text style={s.priceLabel}>Selling</Text>
            <Text style={[s.priceVal, { color: C.caramelText }]}>
              ₹{selling.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        <View style={s.actions}>
          <TouchableOpacity
            style={s.actionBtn}
            onPress={() =>
              router.push({
                pathname: '/bills/bill-form',
                params: { id: item._id },
              })
            }
          >
            <Pencil size={13} color={C.text} />
            <Text style={s.actionText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.actionBtn, s.deleteBtn]}
            onPress={() => handleDelete(item)}
          >
            <Trash2 size={13} color={C.coralText} />
            <Text style={[s.actionText, { color: C.coralText }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderTileItem = (item) => {
    const billAmt = Number(item.billAmount) || 0;
    const selling = Number(item.sellingPrice) || 0;

    return (
      <View style={s.tileCard}>
        <View style={s.tileTop}>
          <View style={s.billNoPill}>
            <Text style={[s.billNoText, { fontSize: 10 }]}>{item.billNumber}</Text>
          </View>
          <View style={s.tileIcons}>
            <TouchableOpacity
              hitSlop={6}
              onPress={() =>
                router.push({
                  pathname: '/bills/bill-form',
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

        <Text style={s.tileSubject} numberOfLines={2}>
          {item.billSubject}
        </Text>
        <Text style={s.tileVendor} numberOfLines={1}>
          {item.vendorName}
        </Text>
        <Text style={s.tileProject} numberOfLines={1}>
          {item.projectDetails?.projectTitle || '—'}
        </Text>

        <View style={s.tilePrices}>
          <Text style={s.tileAmt}>Bill: ₹{billAmt.toLocaleString('en-IN')}</Text>
          <Text style={s.tileSell}>Sell: ₹{selling.toLocaleString('en-IN')}</Text>
        </View>
      </View>
    );
  };

  const tableColumns = [
    {
      key: 'billNumber',
      title: 'Bill No',
      width: 95,
      render: (item) => <Text style={s.tableBillNo}>{item.billNumber}</Text>,
    },
    {
      key: 'subject',
      title: 'Subject',
      width: 155,
      render: (item) => (
        <Text style={s.tableBold} numberOfLines={2}>
          {item.billSubject}
        </Text>
      ),
    },
    {
      key: 'vendor',
      title: 'Vendor',
      width: 130,
      render: (item) => (
        <Text style={s.tableText} numberOfLines={1}>
          {item.vendorName}
        </Text>
      ),
    },
    {
      key: 'project',
      title: 'Project',
      width: 150,
      render: (item) => (
        <View>
          <Text style={s.tableBold} numberOfLines={1}>
            {item.projectDetails?.projectTitle || '—'}
          </Text>
          {item.projectDetails?.clientOrganization ? (
            <Text style={s.tableSub} numberOfLines={1}>
              {item.projectDetails.clientOrganization}
            </Text>
          ) : null}
        </View>
      ),
    },
    {
      key: 'billAmount',
      title: 'Bill Amt',
      width: 95,
      align: 'right',
      render: (item) => (
        <Text style={s.tableBold}>
          ₹{(Number(item.billAmount) || 0).toLocaleString('en-IN')}
        </Text>
      ),
    },
    {
      key: 'inhousePrice',
      title: 'Inhouse',
      width: 95,
      align: 'right',
      render: (item) => (
        <Text style={s.tableText}>
          ₹{(Number(item.inhousePrice) || 0).toLocaleString('en-IN')}
        </Text>
      ),
    },
    {
      key: 'sellingPrice',
      title: 'Selling',
      width: 95,
      align: 'right',
      render: (item) => (
        <Text style={[s.tableBold, { color: C.caramelText }]}>
          ₹{(Number(item.sellingPrice) || 0).toLocaleString('en-IN')}
        </Text>
      ),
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
                pathname: '/bills/bill-form',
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
          <Text style={s.headerTitle}>Vendor Bills</Text>
          <Text style={s.headerSub}>Third-party vendor services &amp; project pricing</Text>
        </View>
        <DrawerAvatarButton />
      </View>

      <View style={s.sectionBar}>
        <View style={s.searchWrap}>
          <Search size={15} color={C.textMuted} />
          <TextInput
            style={s.searchInput}
            placeholder="Search bill no, subject, vendor or project..."
            placeholderTextColor={C.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <TouchableOpacity
          style={s.addBtn}
          onPress={() => router.push('/bills/bill-form')}
          activeOpacity={0.85}
        >
          <Plus size={14} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={s.addBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 10 }} />

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id}
        loading={loading && bills.length === 0}
        loadingText="Loading bills..."
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchBills(true);
        }}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'Bill' : 'Bills'}`}
        defaultViewMode="list"
        renderListItem={renderListItem}
        renderTileItem={renderTileItem}
        tableColumns={tableColumns}
        ListEmptyComponent={
          <View style={s.emptyCard}>
            <Receipt size={32} color={C.textMuted} />
            <Text style={s.emptyTitle}>No vendor bills yet</Text>
            <Text style={s.emptySub}>
              Record third-party vendor bills linked to projects with inhouse and selling prices.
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
  headerTitle: { fontFamily: 'Outfit-Bold', fontSize: 18, color: C.text },
  headerSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.caramel,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 13, color: '#FFFFFF' },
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
  emptyTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 15, color: C.text, marginTop: 4 },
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
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billNoPill: {
    backgroundColor: C.caramelBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  billNoText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 11.5,
    color: C.caramelText,
  },
  marginPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  marginText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
  },
  subjectText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15.5,
    color: C.text,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vendorText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: C.caramelText,
    flex: 1,
  },
  projectText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.textSub,
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    backgroundColor: C.inputBg,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 9,
    paddingHorizontal: 10,
    marginTop: 2,
  },
  priceCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  priceLabel: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11,
    color: C.textSub,
  },
  priceVal: {
    fontFamily: 'Outfit-Bold',
    fontSize: 13.5,
    color: C.text,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 6,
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
  actionText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.text },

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
  },
  tileIcons: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  tileSubject: { fontFamily: 'Outfit-Bold', fontSize: 13.5, color: C.text },
  tileVendor: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.caramelText },
  tileProject: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textSub },
  tilePrices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  tileAmt: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.text },
  tileSell: { fontFamily: 'Outfit-Bold', fontSize: 11.5, color: C.caramelText },

  // Table styles
  tableBillNo: { fontFamily: 'Outfit-Bold', fontSize: 11.5, color: C.caramelText },
  tableBold: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },
  tableText: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.text },
  tableSub: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textSub },
  tableActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
