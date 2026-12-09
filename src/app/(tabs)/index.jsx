import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Image,
  Modal,
  Alert,
  ActivityIndicator,
  Platform,
  RefreshControl,
} from 'react-native';
import Animated, { FadeInDown, FadeIn, SlideInRight } from 'react-native-reanimated';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getUser, clearSession, getRefreshToken } from '@/utils/storage';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached } from '@/utils/cache';
import { ENDPOINTS } from '@/constants/api';
import GreetingHero from '@/components/GreetingHero';
import ClientRecurringPieChart from '@/components/dashboard/ClientRecurringPieChart';
import LatestPipelinesCard from '@/components/dashboard/LatestPipelinesCard';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';
import {
  Users,
  TrendingUp,
  Receipt,
  CalendarClock,
  Plus,
  CheckSquare,
  Users2,
  LogOut,
  X,
  Phone,
  Building2,
  Shield,
  FolderKanban,
  ChevronRight,
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

// ── Design Tokens ─────────────────────────────────────────────────────────────
const C = {
  bg: '#F8F9FC',
  card: '#FFFFFF',
  border: '#EEF0F6',
  borderLight: '#F3F5F9',
  text: '#111625',
  textSub: '#7B8497',
  textMuted: '#9DA6B9',

  // Accents
  caramel: '#C79F6F',
  caramelBg: '#FBF2E3',
  caramelText: '#8C6734',
  caramelBorder: '#EAD5B8',

  coral: '#E8623A',
  coralBg: '#FEECE7',
  coralText: '#C24124',
  coralBorder: '#F9D1C6',

  slate: '#92A1C6',
  slateBg: '#EEF1FA',
  slateText: '#556694',
  slateBorder: '#D8DEEE',

  danger: '#EF4444',
  dangerBg: '#FEE2E2',
};

// ── Initials Generator ────────────────────────────────────────────────────────
function getInitials(name) {
  if (!name) return 'DM';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// ── Metric Stat Card ───────────────────────────────────────────────────────────
function MetricCard({ title, IconComponent, iconColor, value, badgeText, badgeType, delay, onPress }) {
  const isCoral = badgeType === 'coral';
  const badgeBg = isCoral ? C.coralBg : C.caramelBg;
  const badgeColor = isCoral ? C.coralText : C.caramelText;
  const iconBg = isCoral ? C.coralBg : C.caramelBg;

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(450).springify()}
      style={s.metricCard}
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        disabled={!onPress}
        style={{ flex: 1, justifyContent: 'space-between' }}
      >
        <View style={s.metricTopRow}>
          <Text style={s.metricTitle} numberOfLines={1}>{title}</Text>
          <View style={[s.metricIconCircle, { backgroundColor: iconBg }]}>
            {IconComponent ? (
              <IconComponent size={13} color={iconColor || badgeColor} strokeWidth={2.2} />
            ) : null}
          </View>
        </View>

        <View style={s.metricBottomCol}>
          <Text
            style={s.metricValue}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.68}
          >
            {value}
          </Text>
          <View style={[s.metricBadge, { backgroundColor: badgeBg }]}>
            <Text style={[s.metricBadgeText, { color: badgeColor }]} numberOfLines={1}>
              {badgeText}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── Compact Revenue Formatter ─────────────────────────────────────────────────
function formatCompactInr(amount) {
  const num = Number(amount) || 0;
  if (num >= 10000000) {
    return `₹ ${(num / 10000000).toFixed(2).replace(/\.?0+$/, '')}Cr`;
  }
  if (num >= 100000) {
    return `₹ ${(num / 100000).toFixed(2).replace(/\.?0+$/, '')}L`;
  }
  if (num >= 1000) {
    return `₹ ${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `₹ ${num.toLocaleString('en-IN')}`;
}

// ── Main Dashboard Screen ──────────────────────────────────────────────────────
export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState(null);
  const [userName, setUserName] = useState('Alex');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [clients, setClients] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [pipelines, setPipelines] = useState([]);
  const [projects, setProjects] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [bills, setBills] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    Promise.all([
      getCached('clients'),
      getCached('invoices'),
      getCached('pipelines'),
      getCached('projects'),
      getCached('receipts'),
      getCached('bills'),
      getCached('tasks'),
    ]).then(([cCached, iCached, pCached, projCached, recCached, billCached, tCached]) => {
      if (Array.isArray(cCached)) setClients(cCached);
      if (Array.isArray(iCached)) setInvoices(iCached);
      if (Array.isArray(pCached)) setPipelines(pCached);
      if (Array.isArray(projCached)) setProjects(projCached);
      if (Array.isArray(recCached)) setReceipts(recCached);
      if (Array.isArray(billCached)) setBills(billCached);
      if (Array.isArray(tCached)) setTasks(tCached);
    });

    try {
      const [clientsRes, invoicesRes, pipelinesRes, projectsRes, receiptsRes, billsRes, tasksRes] = await Promise.all([
        authFetch(ENDPOINTS.GET_CLIENTS).catch(() => null),
        authFetch(ENDPOINTS.GET_INVOICES).catch(() => null),
        authFetch(ENDPOINTS.GET_PIPELINES).catch(() => null),
        authFetch(ENDPOINTS.GET_PROJECTS).catch(() => null),
        authFetch(ENDPOINTS.GET_RECEIPTS).catch(() => null),
        authFetch(ENDPOINTS.GET_BILLS).catch(() => null),
        authFetch(ENDPOINTS.GET_TASKS).catch(() => null),
      ]);

      if (clientsRes) {
        if (clientsRes.status === 404) {
          setClients([]);
          setCached('clients', []);
        } else {
          const cData = await clientsRes.json();
          if (cData.success && Array.isArray(cData.data)) {
            setClients(cData.data);
            setCached('clients', cData.data);
          }
        }
      }

      if (invoicesRes) {
        if (invoicesRes.status === 404) {
          setInvoices([]);
          setCached('invoices', []);
        } else {
          const iData = await invoicesRes.json();
          if (iData.success && Array.isArray(iData.data)) {
            setInvoices(iData.data);
            setCached('invoices', iData.data);
          }
        }
      }

      if (pipelinesRes) {
        if (pipelinesRes.status === 404) {
          setPipelines([]);
          setCached('pipelines', []);
        } else {
          const pData = await pipelinesRes.json();
          if (pData.success && Array.isArray(pData.data)) {
            setPipelines(pData.data);
            setCached('pipelines', pData.data);
          }
        }
      }

      if (projectsRes) {
        if (projectsRes.status === 404) {
          setProjects([]);
          setCached('projects', []);
        } else {
          const prData = await projectsRes.json();
          if (prData.success && Array.isArray(prData.data)) {
            setProjects(prData.data);
            setCached('projects', prData.data);
          }
        }
      }

      if (receiptsRes) {
        if (receiptsRes.status === 404) {
          setReceipts([]);
          setCached('receipts', []);
        } else {
          const rData = await receiptsRes.json();
          if (rData.success && Array.isArray(rData.data)) {
            setReceipts(rData.data);
            setCached('receipts', rData.data);
          }
        }
      }

      if (billsRes) {
        if (billsRes.status === 404) {
          setBills([]);
          setCached('bills', []);
        } else {
          const bData = await billsRes.json();
          if (bData.success && Array.isArray(bData.data)) {
            setBills(bData.data);
            setCached('bills', bData.data);
          }
        }
      }

      if (tasksRes) {
        if (tasksRes.status === 404) {
          setTasks([]);
          setCached('tasks', []);
        } else {
          const tData = await tasksRes.json();
          if (tData.success && Array.isArray(tData.data)) {
            setTasks(tData.data);
            setCached('tasks', tData.data);
          }
        }
      }
    } catch {
      // Keep last known metrics if offline
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    getUser().then((u) => {
      if (u) {
        setUser(u);
        if (u.name) {
          setUserName(u.name.split(' ')[0]);
        }
      }
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [fetchDashboardData])
  );

  const pipelineMetrics = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const presentPipelines = pipelines.filter((p) => {
      const d = new Date(p.date);
      return !Number.isNaN(d.getTime()) && d >= startOfToday;
    });

    const dueToday = presentPipelines.filter((p) => {
      const d = new Date(p.date);
      return d <= endOfToday;
    }).length;

    return {
      count: presentPipelines.length,
      badgeText:
        dueToday > 0
          ? `${dueToday} Due today`
          : presentPipelines.length > 0
            ? 'Upcoming'
            : 'All clear',
    };
  }, [pipelines]);

  const invoiceMetrics = useMemo(() => {
    const pending = invoices.filter((inv) => {
      const bal =
        inv.balanceAmount !== undefined
          ? Number(inv.balanceAmount)
          : Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0));
      return inv.status !== 'Paid' && bal > 0;
    });
    const totalDue = pending.reduce((sum, inv) => {
      const bal =
        inv.balanceAmount !== undefined
          ? Number(inv.balanceAmount)
          : Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0));
      return sum + (Number.isFinite(bal) ? bal : 0);
    }, 0);
    return {
      pendingCount: pending.length,
      totalDueFormatted: formatCompactInr(totalDue),
    };
  }, [invoices]);

  const clientMetrics = useMemo(() => {
    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();

    const activeClients = clients.filter((c) => c.isActive !== false);
    const newThisMonth = clients.filter((c) => {
      const dt = new Date(c.onboardingDate || c.createdAt);
      return !Number.isNaN(dt.getTime()) && dt.getMonth() === curMonth && dt.getFullYear() === curYear;
    }).length;

    const projectCollection = projects.reduce(
      (sum, p) => sum + (Number(p.paymentAmount) || 0),
      0
    );
    const receiptCollection = receipts.reduce(
      (sum, r) => sum + (Number(r.paymentAmount) || 0),
      0
    );
    const totalRevenue = projectCollection + receiptCollection;
    const recurringCount = activeClients.filter((c) => Boolean(c.isRecurringService)).length;

    return {
      activeCount: activeClients.length,
      totalCount: clients.length,
      newThisMonth,
      revenueFormatted: formatCompactInr(totalRevenue),
      recurringCount,
    };
  }, [clients, projects, receipts, bills]);

  const isStaff = user?.role === 'staff';
  const pendingTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'Completed'),
    [tasks]
  );

  const staffMetrics = useMemo(() => {
    const isCompletedProject = (p) =>
      p?.status === 'Completed' && Number(p?.completionPercentage) === 100;
    const activeProjects = projects.filter((p) => !isCompletedProject(p));
    const totalEarned = projects.reduce(
      (sum, p) => sum + (Number(p.staffAmount) || 0),
      0
    );
    const avgCompletion =
      activeProjects.length > 0
        ? Math.round(
            activeProjects.reduce(
              (sum, p) => sum + (Number(p.completionPercentage) || 0),
              0
            ) / activeProjects.length
          )
        : 0;

    return {
      activeCount: activeProjects.length,
      totalCount: projects.length,
      revenueEarnedFormatted: formatCompactInr(totalEarned),
      avgCompletion,
    };
  }, [projects]);

  const handleLogout = async () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to sign out from the portal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              const refreshToken = await getRefreshToken();
              if (refreshToken) {
                await fetch(ENDPOINTS.LOGOUT, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ refreshToken }),
                }).catch(() => { });
              }
            } catch (e) {
              // Ignore network error on logout
            } finally {
              await clearSession();
              setLoggingOut(false);
              setShowProfileModal(false);
              router.replace('/(auth)/login');
            }
          },
        },
      ]
    );
  };

  const initials = getInitials(user?.name || userName);

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          s.scroll,
          {
            paddingTop: Math.max(insets.top + 14, 28),
            paddingBottom: Math.max(insets.bottom + 40, 56),
          },
        ]}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchDashboardData();
            }}
            colors={[C.caramel]}
            tintColor={C.caramel}
          />
        }
      >
        <View style={s.containerResponsive}>
          {/* Top Navbar */}
          <View style={s.navBar}>
            <View style={s.brandRow}>
              <Image
                source={require('../../../assets/dextor_logo.jpg')}
                style={s.logoImg}
                resizeMode="cover"
              />
              <Text style={s.navTitle}>Dashboard</Text>
            </View>

            {/* User Initials Avatar Button */}
            <DrawerAvatarButton />
          </View>

          {/* Greeting Hero */}
          <GreetingHero
            userName={userName}
            subtitle={
              isStaff
                ? "Here's an overview of your assigned projects."
                : "Here's what's happening at your agency today."
            }
          />

          {/* KPI Grid */}
          {isStaff ? (
            <View style={s.metricsGrid}>
              <View style={s.gridRow}>
                <MetricCard
                  title="Active Projects"
                  IconComponent={FolderKanban}
                  iconColor={C.caramelText}
                  value={String(staffMetrics.activeCount)}
                  badgeText={`${staffMetrics.totalCount} assigned`}
                  badgeType="caramel"
                  delay={100}
                  onPress={() => router.push('/projects')}
                />
                <MetricCard
                  title="Revenue Earned"
                  IconComponent={TrendingUp}
                  iconColor={C.caramelText}
                  value={staffMetrics.revenueEarnedFormatted}
                  badgeText="Project basis"
                  badgeType="caramel"
                  delay={150}
                  onPress={() => router.push('/payouts')}
                />
              </View>
              <View style={s.gridRow}>
                <MetricCard
                  title="Avg. Completion"
                  IconComponent={CheckSquare}
                  iconColor={C.coralText}
                  value={`${staffMetrics.avgCompletion}%`}
                  badgeText={
                    staffMetrics.activeCount > 0
                      ? `${staffMetrics.activeCount} active`
                      : 'No active'
                  }
                  badgeType="coral"
                  delay={200}
                  onPress={() => router.push('/projects')}
                />
                <MetricCard
                  title="Pending Tasks"
                  IconComponent={CheckSquare}
                  iconColor={C.coralText}
                  value={String(pendingTasks.length)}
                  badgeText={
                    pendingTasks.length > 0 ? 'Action needed' : 'All caught up'
                  }
                  badgeType="coral"
                  delay={250}
                  onPress={() => router.push('/tasks')}
                />
              </View>
            </View>
          ) : (
            <View style={s.metricsGrid}>
              <View style={s.gridRow}>
                <MetricCard
                  title="Active Clients"
                  IconComponent={Users}
                  iconColor={C.caramelText}
                  value={String(clientMetrics.activeCount)}
                  badgeText={
                    clientMetrics.newThisMonth > 0
                      ? `+${clientMetrics.newThisMonth} this mo`
                      : `${clientMetrics.totalCount} total`
                  }
                  badgeType="caramel"
                  delay={100}
                  onPress={() => router.push('/(tabs)/clients')}
                />
                <MetricCard
                  title="Client Revenue"
                  IconComponent={TrendingUp}
                  iconColor={C.caramelText}
                  value={clientMetrics.revenueFormatted}
                  badgeText="Overall revenue"
                  badgeType="caramel"
                  delay={150}
                  onPress={() => router.push('/(tabs)/reports')}
                />
              </View>
              <View style={s.gridRow}>
                <MetricCard
                  title="Pending Invoices"
                  IconComponent={Receipt}
                  iconColor={C.coralText}
                  value={String(invoiceMetrics.pendingCount)}
                  badgeText={
                    invoiceMetrics.pendingCount > 0
                      ? `${invoiceMetrics.totalDueFormatted} due`
                      : 'All settled'
                  }
                  badgeType="coral"
                  delay={200}
                  onPress={() => router.push('/(tabs)/documentation/invoice')}
                />
                <MetricCard
                  title="Pipelines"
                  IconComponent={CalendarClock}
                  iconColor={C.coralText}
                  value={String(pipelineMetrics.count)}
                  badgeText={pipelineMetrics.badgeText}
                  badgeType="coral"
                  delay={250}
                  onPress={() => router.push('/pipelines')}
                />
              </View>
            </View>
          )}

          {/* Client Engagement Pie Chart (Owner only) */}
          {!isStaff && <ClientRecurringPieChart clients={clients} />}

          {/* Latest 5 Pipelines (Owner only) */}
          {!isStaff && (
            <LatestPipelinesCard
              pipelines={pipelines}
            />
          )}
        </View>
      </ScrollView>

      {/* ── Slide-Out Navigation & Profile Drawer ──────────────────────────── */}
      <Modal
        visible={showProfileModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={modalStyles.drawerBackdrop}>
          <TouchableOpacity
            style={modalStyles.overlayTouch}
            activeOpacity={1}
            onPress={() => setShowProfileModal(false)}
          />

          <Animated.View
            entering={SlideInRight.duration(220)}
            style={[
              modalStyles.drawerPanel,
              {
                paddingTop: Math.max(insets.top, 16) + 8,
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
            ]}
          >
            <View style={modalStyles.header}>
              <Text style={modalStyles.dialogTitle}>Menu &amp; Profile</Text>
              <TouchableOpacity
                onPress={() => setShowProfileModal(false)}
                style={modalStyles.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={14} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <View style={modalStyles.userHeader}>
              <View style={modalStyles.largeAvatar}>
                <Text style={modalStyles.largeAvatarText}>{initials}</Text>
              </View>
              <View style={modalStyles.userHeaderInfo}>
                <Text style={modalStyles.userName} numberOfLines={1}>
                  {user?.name || userName}
                </Text>
                <Text style={modalStyles.userUsername} numberOfLines={1}>
                  @{user?.username || 'member'}
                </Text>
                <View style={modalStyles.roleBadge}>
                  <Text style={modalStyles.roleBadgeText}>
                    {user?.role === 'owner' ? '👑 Owner' : '👤 Staff'}
                  </Text>
                </View>
              </View>
            </View>

            {(user?.department || user?.phoneNumber) ? (
              <View style={modalStyles.infoSection}>
                {user?.department ? (
                  <View style={modalStyles.infoRow}>
                    <Text style={modalStyles.infoLabel}>Department</Text>
                    <Text style={modalStyles.infoValue}>{user.department}</Text>
                  </View>
                ) : null}
                {user?.phoneNumber ? (
                  <View style={modalStyles.infoRow}>
                    <Text style={modalStyles.infoLabel}>Phone</Text>
                    <Text style={modalStyles.infoValue}>{user.phoneNumber}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={modalStyles.divider} />

            {/* Drawer Navigation Links */}
            <ScrollView
              style={modalStyles.drawerNavScroll}
              showsVerticalScrollIndicator={false}
            >
              <Text style={modalStyles.drawerSectionLabel}>MODULES</Text>
              {[
                {
                  label: 'Pipelines',
                  sub: 'Meetings & reminders',
                  route: '/pipelines',
                  Icon: CalendarClock,
                  color: C.coralText,
                  bg: C.coralBg,
                },
                {
                  label: 'Leads',
                  sub: 'Prospective organizations',
                  route: '/leads',
                  Icon: Users2,
                  color: C.caramelText,
                  bg: C.caramelBg,
                },
                {
                  label: 'Projects',
                  sub: 'Client scope & payments',
                  route: '/projects',
                  Icon: FolderKanban,
                  color: '#1D4ED8',
                  bg: '#DBEAFE',
                },
                {
                  label: 'Vendor Bills',
                  sub: 'Third-party vendor services',
                  route: '/bills',
                  Icon: Receipt,
                  color: '#059669',
                  bg: '#DCFCE7',
                },
                {
                  label: 'Invoices',
                  sub: 'Billing & payment status',
                  route: '/(tabs)/documentation/invoice',
                  Icon: CheckSquare,
                  color: C.text,
                  bg: '#F3F5F9',
                },
              ].map((item) => (
                <TouchableOpacity
                  key={item.route}
                  style={modalStyles.drawerNavItem}
                  activeOpacity={0.75}
                  onPress={() => {
                    setShowProfileModal(false);
                    router.push(item.route);
                  }}
                >
                  <View style={[modalStyles.drawerIconWrap, { backgroundColor: item.bg }]}>
                    <item.Icon size={16} color={item.color} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={modalStyles.drawerNavTitle}>{item.label}</Text>
                    <Text style={modalStyles.drawerNavSub}>{item.sub}</Text>
                  </View>
                  <ChevronRight size={15} color={C.textMuted} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={modalStyles.divider} />

            <TouchableOpacity
              style={modalStyles.logoutBtn}
              onPress={handleLogout}
              disabled={loggingOut}
              activeOpacity={0.8}
            >
              {loggingOut ? (
                <ActivityIndicator color={C.danger} size="small" />
              ) : (
                <>
                  <LogOut size={16} color={C.danger} strokeWidth={2} style={{ marginRight: 6 }} />
                  <Text style={modalStyles.logoutText}>Log Out</Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

// ── Screen Styles ─────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },
  scroll: {
    paddingHorizontal: 20,
  },
  containerResponsive: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },

  // Navbar
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoImg: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E8EAEF',
  },
  navTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 21,
    color: C.text,
    letterSpacing: -0.2,
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.caramel,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: C.caramel,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  avatarInitials: {
    fontFamily: 'Outfit-Bold',
    fontSize: 14,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },

  // Greeting
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 20,
    gap: 12,
  },
  greetingTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 24,
    color: C.text,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  greetingSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    marginTop: 2,
  },
  sprintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.caramelBg,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    flexShrink: 0,
  },
  sprintDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.caramelText,
  },
  sprintText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11.5,
    color: C.caramelText,
  },

  // 2x2 Grid
  metricsGrid: {
    gap: 12,
    marginBottom: 18,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 16,
    minHeight: 104,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#6B7280',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  metricTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricTitle: {
    fontFamily: 'Outfit-Medium',
    fontSize: 12.5,
    color: C.textSub,
    flex: 1,
    paddingRight: 6,
  },
  metricIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIcon: {
    fontSize: 12,
  },
  metricBottomCol: {
    alignItems: 'flex-start',
    gap: 6,
  },
  metricValue: {
    fontFamily: 'Outfit-Bold',
    fontSize: 24,
    color: C.text,
    letterSpacing: -0.4,
    width: '100%',
  },
  metricBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  metricBadgeText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
  },

  // Action Buttons
  actionScroll: {
    marginBottom: 20,
    marginHorizontal: -20,
  },
  actionScrollContent: {
    paddingHorizontal: 20,
    gap: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  newClientBtn: {
    flexDirection: 'row',
    backgroundColor: C.caramel,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 9,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: C.caramel,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  newClientText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.card,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  actionPillIcon: {
    fontSize: 13,
  },
  actionPillText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13,
    color: C.text,
  },

  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 18,
    color: C.text,
    letterSpacing: -0.2,
  },
  viewAllText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: C.caramelText,
  },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  liveText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
    color: C.textMuted,
  },

  // Deadlines
  deadlinesList: {
    gap: 12,
    marginBottom: 24,
  },
  deadlineCard: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#6B7280',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  deadlineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  deadlineTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15.5,
    color: C.text,
    flex: 1,
    paddingRight: 8,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    flexShrink: 0,
  },
  statusBadgeText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
  },
  deadlineSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    marginBottom: 14,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressTrackContainer: {
    flex: 1,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F0F2F7',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12,
    color: C.text,
    width: 34,
    textAlign: 'right',
  },

  // Team Pulse
  pulseCard: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#6B7280',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
    marginBottom: 20,
  },
  pulseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  pulseAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#F0F2F7',
  },
  pulseAvatarFallback: {
    backgroundColor: C.slateBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseAvatarFallbackText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 13,
    color: C.slateText,
  },
  pulseContent: {
    flex: 1,
    gap: 2,
  },
  pulseText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.text,
    lineHeight: 18,
  },
  pulseName: {
    fontFamily: 'Outfit-Bold',
    color: C.text,
  },
  pulseTime: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textMuted,
  },
  pulseDivider: {
    height: 1,
    backgroundColor: C.borderLight,
    marginVertical: 8,
  },
});

// ── Modal Styles ──────────────────────────────────────────────────────────────
const modalStyles = StyleSheet.create({
  drawerBackdrop: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  overlayTouch: {
    ...StyleSheet.absoluteFillObject,
  },
  drawerPanel: {
    width: Math.min(width * 0.82, 320),
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: -6, height: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 12,
    borderLeftWidth: 1,
    borderLeftColor: '#EEF0F6',
  },
  drawerNavScroll: {
    flex: 1,
    marginBottom: 12,
  },
  drawerSectionLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10.5,
    color: '#9DA6B9',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  drawerNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: '#F8F9FC',
    borderWidth: 1,
    borderColor: '#EEF0F6',
  },
  drawerIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerNavTitle: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 14,
    color: '#111625',
  },
  drawerNavSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: '#7B8497',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dialogTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 17,
    color: '#111625',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F3F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 12,
    color: '#7B8497',
    fontFamily: 'Outfit-Medium',
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 16,
  },
  largeAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.caramel,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: C.caramel,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  largeAvatarText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 22,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  userHeaderInfo: {
    flex: 1,
    gap: 3,
  },
  userName: {
    fontFamily: 'Outfit-Bold',
    fontSize: 18,
    color: '#111625',
  },
  userUsername: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: '#7B8497',
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: C.caramelBg,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    marginTop: 2,
  },
  roleBadgeText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.caramelText,
  },
  infoSection: {
    backgroundColor: '#F8F9FC',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: C.borderLight,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: '#7B8497',
  },
  infoValue: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: '#111625',
  },
  divider: {
    height: 1,
    backgroundColor: '#EEF0F6',
    marginBottom: 14,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.dangerBg,
    borderRadius: 14,
    paddingVertical: 12,
  },
  logoutIcon: {
    fontSize: 15,
  },
  logoutText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 14,
    color: C.danger,
  },
  staffTasksCard: {
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    marginTop: 14,
    gap: 10,
  },
  staffTasksHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  staffTasksTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15,
    color: C.text,
  },
  staffTasksLink: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.caramelText,
  },
  staffTasksEmpty: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    paddingVertical: 10,
  },
  staffTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  staffTaskRowTitle: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13.5,
    color: C.text,
  },
  staffTaskRowSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textSub,
    marginTop: 2,
  },
  staffTaskStatusPill: {
    backgroundColor: C.caramelBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  staffTaskStatusText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10.5,
    color: C.caramelText,
  },
});
