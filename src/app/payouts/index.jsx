import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  PanResponder,
  Animated,
  Alert,
  StatusBar,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Wallet,
  IndianRupee,
  User as UserIcon,
  Calendar,
  CreditCard,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Trash2,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react-native';

import { C, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getUser } from '@/utils/storage';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import FormModal from '@/components/ui/FormModal';
import { toast } from '@/components/ui/ToastProvider';

const PAYMENT_MODES = ['UPI', 'Bank Transfer', 'Cash', 'Cheque', 'Other'];
const FILTER_TABS = ['All', 'Unpaid', 'Partial', 'Paid'];

const STATUS_STYLE = {
  Paid: { bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' },
  Partial: { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' },
  Unpaid: { bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' },
};

function formatInr(val) {
  return `₹${(Number(val) || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(isoOrDate) {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function SwipeablePayoutCard({
  item,
  isOwner,
  onSwipePay,
  onDeleteLog,
}) {
  const [expanded, setExpanded] = useState(false);
  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gs) =>
          isOwner && Math.abs(gs.dx) > 12 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.5,
        onPanResponderMove: (_, gs) => {
          const clamped = Math.max(-130, Math.min(130, gs.dx));
          translateX.setValue(clamped);
        },
        onPanResponderRelease: (_, gs) => {
          if (Math.abs(gs.dx) > 75) {
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 6,
            }).start();
            onSwipePay(item);
          } else {
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 8,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        },
      }),
    [item, onSwipePay, translateX]
  );

  const st = STATUS_STYLE[item.payoutStatus] || STATUS_STYLE.Unpaid;
  const progressPct =
    item.totalPayout > 0
      ? Math.min(100, Math.round((item.paidAmount / item.totalPayout) * 100))
      : 0;

  return (
    <View style={s.swipeContainer}>
      {/* Foreground Card */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[s.card, { transform: [{ translateX }] }]}
      >
        {/* Top Row: Project & Status */}
        <View style={s.cardTopRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={s.projectTitle} numberOfLines={1}>
              {item.projectTitle}
            </Text>
            <Text style={s.projectSub} numberOfLines={1}>
              {item.organizationName || 'Client'}
              {item.service ? ` • ${item.service}` : ''}
            </Text>
          </View>
          <View style={[s.statusBadge, { backgroundColor: st.bg, borderColor: st.border }]}>
            <Text style={[s.statusText, { color: st.text }]}>
              {item.payoutStatus}
            </Text>
          </View>
        </View>

        {/* Employee Pill */}
        <View style={s.employeeRow}>
          <View style={s.empPill}>
            <UserIcon size={12} color={C.caramelText} />
            <Text style={s.empName} numberOfLines={1}>
              {item.employeeDetails?.name || 'Employee'}
            </Text>
            {item.employeeDetails?.username ? (
              <Text style={s.empUser}>@{item.employeeDetails.username}</Text>
            ) : null}
          </View>
          {item.balanceAmount > 0 ? (
            isOwner ? (
              <TouchableOpacity
                style={s.payNowBtn}
                onPress={() => onSwipePay(item)}
                activeOpacity={0.8}
              >
                <Text style={s.payNowText}>Pay</Text>
                <ArrowRight size={12} color="#FFFFFF" />
              </TouchableOpacity>
            ) : null
          ) : (
            <View style={s.settledPill}>
              <CheckCircle2 size={12} color="#15803D" />
              <Text style={s.settledText}>Settled</Text>
            </View>
          )}
        </View>

        {/* 3-Column Financial Breakdown */}
        <View style={s.finGrid}>
          <View style={s.finCell}>
            <Text style={s.finLabel}>Total Payout</Text>
            <Text style={s.finVal}>{formatInr(item.totalPayout)}</Text>
          </View>
          <View style={s.finDivider} />
          <View style={s.finCell}>
            <Text style={s.finLabel}>Paid</Text>
            <Text style={[s.finVal, { color: '#15803D' }]}>
              {formatInr(item.paidAmount)}
            </Text>
          </View>
          <View style={s.finDivider} />
          <View style={s.finCell}>
            <Text style={s.finLabel}>Balance</Text>
            <Text
              style={[
                s.finVal,
                { color: item.balanceAmount > 0 ? C.coralText : '#15803D' },
              ]}
            >
              {formatInr(item.balanceAmount)}
            </Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={s.progressTrack}>
          <View
            style={[
              s.progressFill,
              {
                width: `${progressPct}%`,
                backgroundColor:
                  item.balanceAmount === 0 ? '#16A34A' : C.caramel,
              },
            ]}
          />
        </View>

        {/* Footer: Swipe hint + History toggle */}
        <View style={s.cardFooter}>
          <Text style={s.swipeHint}>
            {isOwner
              ? item.balanceAmount > 0
                ? 'Swipe card to log payment'
                : 'Full payout completed'
              : item.balanceAmount > 0
                ? 'Balance pending'
                : 'Full payout received'}
          </Text>

          {item.payouts && item.payouts.length > 0 ? (
            <TouchableOpacity
              style={s.historyToggle}
              onPress={() => setExpanded((prev) => !prev)}
              activeOpacity={0.7}
            >
              <Clock size={12} color={C.caramelText} />
              <Text style={s.historyToggleText}>
                Logs ({item.payouts.length})
              </Text>
              {expanded ? (
                <ChevronUp size={14} color={C.caramelText} />
              ) : (
                <ChevronDown size={14} color={C.caramelText} />
              )}
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Expandable Payment History Logs */}
        {expanded && item.payouts && item.payouts.length > 0 ? (
          <View style={s.historyList}>
            {item.payouts.map((log) => (
              <View key={log._id} style={s.historyRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={s.historyTopLine}>
                    <Text style={s.historyAmount}>{formatInr(log.amount)}</Text>
                    <View style={s.modeBadge}>
                      <CreditCard size={10} color={C.slateText} />
                      <Text style={s.modeBadgeText}>{log.paymentMode}</Text>
                    </View>
                  </View>
                  <View style={s.historyMetaLine}>
                    <Calendar size={11} color={C.textMuted} />
                    <Text style={s.historyDate}>{formatDate(log.paymentDate)}</Text>
                    {log.notes ? (
                      <Text style={s.historyNotes} numberOfLines={1}>
                        • {log.notes}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {isOwner ? (
                  <TouchableOpacity
                    style={s.deleteLogBtn}
                    onPress={() => onDeleteLog(log, item.projectTitle)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Trash2 size={14} color={C.danger} />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

export default function PayoutsPage() {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    totalPayable: 0,
    totalPaid: 0,
    totalBalance: 0,
    projectCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  // Modal state
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const currentUser = await getUser();
      setUser(currentUser);

      const res = await authFetch(ENDPOINTS.GET_PAYOUTS);
      const data = await res.json();
      if (data.success) {
        setItems(Array.isArray(data.data) ? data.data : []);
        if (data.summary) setSummary(data.summary);
      } else {
        setItems([]);
      }
    } catch (err) {
      toast.error('Failed to load payouts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeFilter !== 'All' && item.payoutStatus !== activeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.projectTitle?.toLowerCase().includes(q) ||
        item.organizationName?.toLowerCase().includes(q) ||
        item.employeeDetails?.name?.toLowerCase().includes(q) ||
        item.employeeDetails?.username?.toLowerCase().includes(q) ||
        item.service?.toLowerCase().includes(q)
      );
    });
  }, [items, activeFilter, search]);

  const handleOpenPayModal = useCallback((item) => {
    setSelectedItem(item);
    setPayModalOpen(true);
  }, []);

  const handleSubmitPayout = async (formValues) => {
    if (!selectedItem) return;
    const numericAmount = Number(formValues.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch(ENDPOINTS.CREATE_PAYOUT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: selectedItem.projectId,
          amount: numericAmount,
          paymentDate: formValues.paymentDate || getTodayIso(),
          paymentMode: formValues.paymentMode || 'UPI',
          notes: formValues.notes || '',
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(
          `Logged ${formatInr(numericAmount)} for ${selectedItem.employeeDetails?.name || 'employee'}`
        );
        setPayModalOpen(false);
        setSelectedItem(null);
        await loadData();
      } else {
        toast.error(data.message || 'Could not log payout');
      }
    } catch (err) {
      toast.error('Network error logging payout');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = useCallback(
    (log, projectTitle) => {
      Alert.alert(
        'Delete Payout Log',
        `Remove ${formatInr(log.amount)} (${log.paymentMode}) from "${projectTitle}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                const res = await authFetch(ENDPOINTS.DELETE_PAYOUT(log._id), {
                  method: 'DELETE',
                });
                const data = await res.json();
                if (data.success) {
                  toast.success('Payout log removed');
                  loadData();
                } else {
                  toast.error(data.message || 'Failed to delete log');
                }
              } catch {
                toast.error('Network error deleting log');
              }
            },
          },
        ]
      );
    },
    [loadData]
  );

  const modalInitialValues = useMemo(() => {
    if (!selectedItem) return {};
    const defaultAmt =
      selectedItem.balanceAmount > 0 ? String(selectedItem.balanceAmount) : '';
    return {
      amount: defaultAmt,
      paymentDate: getTodayIso(),
      paymentMode: 'UPI',
      notes: '',
    };
  }, [selectedItem]);

  const modalFields = useMemo(
    () => [
      {
        name: 'amount',
        label: 'Payment Amount (₹)',
        placeholder: 'e.g. 1000',
        keyboardType: 'numeric',
        required: true,
        icon: <IndianRupee size={15} color={C.caramelText} />,
      },
      {
        name: 'paymentDate',
        label: 'Payment Date',
        type: 'date',
        required: true,
      },
      {
        name: 'paymentMode',
        label: 'Mode of Payment',
        type: 'chips',
        options: PAYMENT_MODES,
        required: true,
      },
      {
        name: 'notes',
        label: 'Notes (Optional)',
        placeholder: 'Transaction ref / remarks',
        multiline: true,
      },
    ],
    []
  );

  const isOwner = user?.role === 'owner';

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <PageHeader
        navTitle="Payouts"
        heading="Payouts"
        subtitle={
          isOwner
            ? 'Swipe a project card to log employee payment'
            : 'Your assigned project payouts & balances'
        }
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder={
          isOwner ? 'Search project or employee...' : 'Search your projects...'
        }
      >
        {/* Summary Stats Strip */}
        <View style={s.summaryStrip}>
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>Total Payable</Text>
            <Text style={s.summaryVal}>{formatInr(summary.totalPayable)}</Text>
          </View>
          <View style={s.summaryDivider} />
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>Paid</Text>
            <Text style={[s.summaryVal, { color: '#15803D' }]}>
              {formatInr(summary.totalPaid)}
            </Text>
          </View>
          <View style={s.summaryDivider} />
          <View style={s.summaryItem}>
            <Text style={s.summaryLabel}>Balance</Text>
            <Text style={[s.summaryVal, { color: C.coralText }]}>
              {formatInr(summary.totalBalance)}
            </Text>
          </View>
        </View>
      </PageHeader>

      {/* Filter Chips */}
      <View style={s.filterRow}>
        {FILTER_TABS.map((tab) => {
          const active = activeFilter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[s.filterChip, active && s.filterChipActive]}
              onPress={() => setActiveFilter(tab)}
              activeOpacity={0.75}
            >
              <Text style={[s.filterChipText, active && s.filterChipTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.caramel} />
          <Text style={s.loadingText}>Loading project payouts...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => String(item.projectId)}
          contentContainerStyle={[
            s.listContent,
            { paddingBottom: Math.max(insets.bottom + 24, 32) },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
              colors={[C.caramel]}
              tintColor={C.caramel}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Wallet size={28} color={C.caramelText} />}
              title="No Payouts Found"
              message={
                search || activeFilter !== 'All'
                  ? 'Try adjusting your search or status filter.'
                  : 'Assign an employee and staff payout amount on a project to track payouts here.'
              }
            />
          }
          renderItem={({ item }) => (
            <SwipeablePayoutCard
              item={item}
              isOwner={isOwner}
              onSwipePay={handleOpenPayModal}
              onDeleteLog={handleDeleteLog}
            />
          )}
        />
      )}

      {/* Log Payout Modal */}
      <FormModal
        visible={payModalOpen}
        title="Log Employee Payout"
        subtitle={
          selectedItem
            ? `${selectedItem.projectTitle} • ${selectedItem.employeeDetails?.name || 'Employee'} (Bal: ${formatInr(selectedItem.balanceAmount)})`
            : ''
        }
        fields={modalFields}
        initialValues={modalInitialValues}
        submitLabel="Log Payment"
        submitting={submitting}
        onClose={() => {
          setPayModalOpen(false);
          setSelectedItem(null);
        }}
        onSubmit={handleSubmitPayout}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: C.textSub,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginTop: 12,
    marginBottom: 12,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: C.border,
  },
  summaryLabel: {
    fontSize: 11,
    fontFamily: 'Outfit-Medium',
    color: C.textSub,
  },
  summaryVal: {
    fontSize: 15,
    fontFamily: 'Outfit-Bold',
    color: C.text,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F3F5F9',
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: {
    backgroundColor: C.text,
    borderColor: C.text,
  },
  filterChipText: {
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
    color: C.textSub,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 12,
  },
  swipeContainer: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  projectTitle: {
    fontSize: 15,
    fontFamily: 'Outfit-SemiBold',
    color: C.text,
  },
  projectSub: {
    fontSize: 12,
    fontFamily: 'Outfit-Regular',
    color: C.textSub,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'Outfit-SemiBold',
  },
  employeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  empPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.caramelBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    flexShrink: 1,
  },
  empName: {
    fontSize: 12,
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
  empUser: {
    fontSize: 11,
    fontFamily: 'Outfit-Regular',
    color: C.caramelText,
    opacity: 0.8,
  },
  payNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.text,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  payNowText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Outfit-SemiBold',
  },
  settledPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  settledText: {
    color: '#15803D',
    fontSize: 11,
    fontFamily: 'Outfit-SemiBold',
  },
  finGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FC',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  finCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  finDivider: {
    width: 1,
    height: 24,
    backgroundColor: C.border,
  },
  finLabel: {
    fontSize: 11,
    fontFamily: 'Outfit-Regular',
    color: C.textSub,
  },
  finVal: {
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
    color: C.text,
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#EEF0F6',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  swipeHint: {
    fontSize: 11,
    fontFamily: 'Outfit-Regular',
    color: C.textMuted,
  },
  historyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  historyToggleText: {
    fontSize: 12,
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
  historyList: {
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
    paddingTop: 10,
    gap: 8,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FC',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  historyTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyAmount: {
    fontSize: 13,
    fontFamily: 'Outfit-Bold',
    color: C.text,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF1FA',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  modeBadgeText: {
    fontSize: 10,
    fontFamily: 'Outfit-SemiBold',
    color: C.slateText,
  },
  historyMetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  historyDate: {
    fontSize: 11,
    fontFamily: 'Outfit-Regular',
    color: C.textSub,
  },
  historyNotes: {
    fontSize: 11,
    fontFamily: 'Outfit-Regular',
    color: C.textMuted,
    flexShrink: 1,
  },
  deleteLogBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
});
