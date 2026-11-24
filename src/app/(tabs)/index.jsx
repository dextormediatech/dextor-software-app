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
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getUser, clearSession, getRefreshToken } from '@/utils/storage';
import { authFetch } from '@/utils/authFetch';
import { ENDPOINTS } from '@/constants/api';
import GreetingHero from '@/components/GreetingHero';
import ClientRecurringPieChart from '@/components/dashboard/ClientRecurringPieChart';
import ServiceSalesBarChart from '@/components/dashboard/ServiceSalesBarChart';
import {
  Users,
  TrendingUp,
  Receipt,
  CheckCircle2,
  Plus,
  CheckSquare,
  LogOut,
  X,
  Phone,
  Building2,
  Shield,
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
function MetricCard({ title, IconComponent, iconColor, value, badgeText, badgeType, delay }) {
  const isCoral = badgeType === 'coral';
  const badgeBg = isCoral ? C.coralBg : C.caramelBg;
  const badgeColor = isCoral ? C.coralText : C.caramelText;
  const iconBg = isCoral ? C.coralBg : C.caramelBg;

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(450).springify()}
      style={s.metricCard}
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
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardClients = useCallback(async () => {
    try {
      const res = await authFetch(ENDPOINTS.GET_CLIENTS);
      if (res.status === 404) {
        setClients([]);
        return;
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setClients(data.data);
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
      fetchDashboardClients();
    }, [fetchDashboardClients])
  );

  const clientMetrics = useMemo(() => {
    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();

    const activeClients = clients.filter((c) => c.isActive !== false);
    const newThisMonth = clients.filter((c) => {
      const dt = new Date(c.onboardingDate || c.createdAt);
      return !Number.isNaN(dt.getTime()) && dt.getMonth() === curMonth && dt.getFullYear() === curYear;
    }).length;

    const totalRevenue = activeClients.reduce(
      (sum, c) => sum + (Number(c.projectAmount) || 0),
      0
    );
    const recurringCount = activeClients.filter((c) => Boolean(c.isRecurringService)).length;

    return {
      activeCount: activeClients.length,
      totalCount: clients.length,
      newThisMonth,
      revenueFormatted: formatCompactInr(totalRevenue),
      recurringCount,
    };
  }, [clients]);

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
        contentContainerStyle={[
          s.scroll,
          {
            paddingTop: Math.max(insets.top + 14, 28),
            paddingBottom: 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchDashboardClients();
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
            <TouchableOpacity
              style={s.avatarWrap}
              onPress={() => setShowProfileModal(true)}
              activeOpacity={0.8}
            >
              <Text style={s.avatarInitials}>{initials}</Text>
            </TouchableOpacity>
          </View>

          {/* Greeting Hero */}
          <GreetingHero
            userName={userName}
            subtitle="Here's what's happening at your agency today."
          />

          {/* 2x2 Metric Grid */}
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
              />
              <MetricCard
                title="Client Revenue"
                IconComponent={TrendingUp}
                iconColor={C.caramelText}
                value={clientMetrics.revenueFormatted}
                badgeText={
                  clientMetrics.recurringCount > 0
                    ? `${clientMetrics.recurringCount} recurring`
                    : 'Project value'
                }
                badgeType="caramel"
                delay={150}
              />
            </View>
            <View style={s.gridRow}>
              <MetricCard
                title="Pending Invoices"
                IconComponent={Receipt}
                iconColor={C.coralText}
                value="4"
                badgeText="Due soon"
                badgeType="coral"
                delay={200}
              />
              <MetricCard
                title="Tasks Due"
                IconComponent={CheckCircle2}
                iconColor={C.coralText}
                value="7"
                badgeText="3 Urgent"
                badgeType="coral"
                delay={250}
              />
            </View>
          </View>

          {/* Quick Action Buttons */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.actionScrollContent}
            style={s.actionScroll}
          >
            <TouchableOpacity
              style={s.newClientBtn}
              onPress={() => router.push('/(tabs)/clients')}
              activeOpacity={0.85}
            >
              <Plus size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 5 }} />
              <Text style={s.newClientText}>New Client</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={s.actionPill}
              onPress={() => router.push('/(tabs)/employees')}
              activeOpacity={0.8}
            >
              <Plus size={13} color={C.text} strokeWidth={2} style={{ marginRight: 2 }} />
              <Text style={s.actionPillText}>New Employee</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.actionPill} activeOpacity={0.8}>
              <CheckSquare size={13} color={C.text} strokeWidth={2} style={{ marginRight: 2 }} />
              <Text style={s.actionPillText}>Add Task</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.actionPill} activeOpacity={0.8}>
              <Receipt size={13} color={C.coral} strokeWidth={2} style={{ marginRight: 2 }} />
              <Text style={s.actionPillText}>Invoice</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Client Engagement Pie Chart */}
          <ClientRecurringPieChart clients={clients} />

          {/* Top Selling Primary Services Bar Chart */}
          <ServiceSalesBarChart clients={clients} />
        </View>
      </ScrollView>

      {/* ── User Profile Dialog Modal ─────────────────────────────────────── */}
      <Modal
        visible={showProfileModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={modalStyles.backdrop}>
          <TouchableOpacity
            style={modalStyles.overlayTouch}
            activeOpacity={1}
            onPress={() => setShowProfileModal(false)}
          />

          <View style={modalStyles.dialog}>
            <View style={modalStyles.header}>
              <Text style={modalStyles.dialogTitle}>User Profile</Text>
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

              <View style={modalStyles.infoRow}>
                <Text style={modalStyles.infoLabel}>System Role</Text>
                <Text style={modalStyles.infoValue}>
                  {user?.role ? user.role.toUpperCase() : 'STAFF'}
                </Text>
              </View>
            </View>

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
                  <Text style={modalStyles.logoutText}>Log Out from Portal</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  overlayTouch: {
    ...StyleSheet.absoluteFillObject,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#EEF0F6',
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
});
