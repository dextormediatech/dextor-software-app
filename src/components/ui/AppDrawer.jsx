import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Animated, { SlideInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, usePathname } from 'expo-router';
import {
  LayoutDashboard,
  Users,
  Handshake,
  CalendarClock,
  Users2,
  FolderKanban,
  CheckSquare,
  Wallet,
  Receipt,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  X,
  ChevronRight,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { hasPageAccess } from '@/constants/rbac';
import { getUser, clearSession, getRefreshToken } from '@/utils/storage';

const { width } = Dimensions.get('window');

const AppDrawerContext = createContext({
  openDrawer: () => { },
  closeDrawer: () => { },
  initials: 'DM',
  user: null,
});

export function useAppDrawer() {
  return useContext(AppDrawerContext);
}

export function DrawerAvatarButton({ style }) {
  const { openDrawer, initials } = useAppDrawer();
  return (
    <TouchableOpacity
      style={[s.avatarBtn, style]}
      onPress={openDrawer}
      activeOpacity={0.8}
      accessibilityLabel="Open navigation drawer"
    >
      <Text style={s.avatarBtnText}>{initials}</Text>
    </TouchableOpacity>
  );
}

const NAV_ITEMS = [
  {
    permKey: 'dashboard',
    label: 'Dashboard',
    sub: 'Overview & metrics',
    route: '/(tabs)',
    match: ['/', '/index'],
    Icon: LayoutDashboard,
    color: C.text,
    bg: '#F3F5F9',
  },
  {
    permKeys: ['employees', 'clients', 'leads'],
    label: 'Management',
    sub: 'Team, clients & leads',
    route: '/(tabs)/management',
    match: ['/management', '/employees', '/clients', '/leads'],
    Icon: Users,
    color: C.caramelText,
    bg: C.caramelBg,
  },
  {
    permKey: 'pipelines',
    label: 'Pipelines',
    sub: 'Meetings & reminders',
    route: '/pipelines',
    match: ['/pipelines'],
    Icon: CalendarClock,
    color: C.coralText,
    bg: C.coralBg,
  },
  {
    permKeys: ['projects', 'project_costs'],
    label: 'Projects',
    sub: 'Projects & project costs',
    route: '/(tabs)/projects-hub',
    match: ['/projects-hub', '/projects', '/project-costs'],
    Icon: FolderKanban,
    color: '#1D4ED8',
    bg: '#DBEAFE',
  },
  {
    permKey: 'tasks',
    label: 'Tasks',
    sub: 'Team & freelancer tasks',
    route: '/tasks',
    match: ['/tasks'],
    Icon: CheckSquare,
    color: '#0D9488',
    bg: '#CCFBF1',
  },
  {
    permKey: 'payouts',
    alwaysVisible: true,
    label: 'Payouts',
    sub: 'Project payouts & balances',
    route: '/payouts',
    match: ['/payouts'],
    Icon: Wallet,
    color: '#B45309',
    bg: '#FEF3C7',
  },
  {
    permKey: 'bills',
    label: 'Vendor Bills',
    sub: 'Third-party vendor services',
    route: '/bills',
    match: ['/bills'],
    Icon: Receipt,
    color: '#059669',
    bg: '#DCFCE7',
  },
  {
    permKey: 'documentation',
    label: 'Docs & Billing',
    sub: 'Quotations, invoices & receipts',
    route: '/(tabs)/documentation',
    match: ['/documentation'],
    Icon: FileText,
    color: '#7C3AED',
    bg: '#EDE9FE',
  },
  {
    permKey: 'reports',
    label: 'Reports',
    sub: 'Agency Reports',
    route: '/(tabs)/reports',
    match: ['/reports'],
    Icon: BarChart3,
    color: '#0284C7',
    bg: '#E0F2FE',
  },
  {
    permKey: 'settings',
    label: 'Settings',
    sub: 'Services & departments',
    route: '/(tabs)/settings',
    match: ['/settings'],
    Icon: Settings,
    color: C.textSub,
    bg: '#F1F5F9',
  },
];

export function AppDrawerProvider({ children }) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [user, setUser] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadUser = useCallback(async () => {
    try {
      const u = await getUser();
      if (u) setUser(u);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser, pathname]);

  const openDrawer = useCallback(() => {
    loadUser();
    setVisible(true);
  }, [loadUser]);

  const closeDrawer = useCallback(() => {
    setVisible(false);
  }, []);

  const userName = user?.name || user?.username || 'Member';
  const initials = useMemo(() => {
    return (
      userName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || 'DM'
    );
  }, [userName]);

  const handleLogout = async () => {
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
      await clearSession();
      setVisible(false);
      router.replace('/(auth)/login');
    } catch {
      setVisible(false);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <AppDrawerContext.Provider value={{ openDrawer, closeDrawer, initials, user }}>
      {children}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={closeDrawer}
      >
        <View style={s.drawerBackdrop}>
          <TouchableOpacity
            style={s.overlayTouch}
            activeOpacity={1}
            onPress={closeDrawer}
          />

          <Animated.View
            entering={SlideInRight.duration(220)}
            style={[
              s.drawerPanel,
              {
                paddingTop: Math.max(insets.top, 16) + 8,
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
            ]}
          >
            <View style={s.header}>
              <Text style={s.dialogTitle}>Menu &amp; Profile</Text>
              <TouchableOpacity
                onPress={closeDrawer}
                style={s.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={14} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <View style={s.userHeader}>
              <View style={s.largeAvatar}>
                <Text style={s.largeAvatarText}>{initials}</Text>
              </View>
              <View style={s.userHeaderInfo}>
                <Text style={s.userName} numberOfLines={1}>
                  {user?.name || userName}
                </Text>
                <Text style={s.userUsername} numberOfLines={1}>
                  @{user?.username || 'member'}
                </Text>
              </View>
            </View>

            {user?.department || user?.designation || user?.phoneNumber ? (
              <View style={s.infoSection}>
                {user?.designation ? (
                  <View style={s.infoRow}>
                    <Text style={s.infoLabel}>Designation</Text>
                    <Text style={s.infoValue}>{user.designation}</Text>
                  </View>
                ) : null}
                {user?.department ? (
                  <View style={s.infoRow}>
                    <Text style={s.infoLabel}>Department</Text>
                    <Text style={s.infoValue}>{user.department}</Text>
                  </View>
                ) : null}
                {user?.phoneNumber ? (
                  <View style={s.infoRow}>
                    <Text style={s.infoLabel}>Phone</Text>
                    <Text style={s.infoValue}>{user.phoneNumber}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={s.divider} />

            <ScrollView style={s.drawerNavScroll} showsVerticalScrollIndicator={false}>
              <Text style={s.drawerSectionLabel}>NAVIGATION</Text>
              {NAV_ITEMS.filter((item) => {
                if (item.alwaysVisible) return true;
                return item.permKeys
                  ? item.permKeys.some((k) => hasPageAccess(user, k))
                  : hasPageAccess(user, item.permKey);
              }).map((item) => {
                const isActive = item.match.some((m) =>
                  m === '/' ? pathname === '/' : pathname.startsWith(m)
                );
                return (
                  <TouchableOpacity
                    key={item.route}
                    style={[s.drawerNavItem, isActive && s.drawerNavItemActive]}
                    activeOpacity={0.75}
                    onPress={() => {
                      closeDrawer();
                      setTimeout(() => {
                        router.navigate(item.route);
                      }, 60);
                    }}
                  >
                    <View style={[s.drawerIconWrap, { backgroundColor: item.bg }]}>
                      <item.Icon size={16} color={item.color} strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.drawerNavTitle, isActive && { color: C.caramelText }]}>
                        {item.label}
                      </Text>
                      <Text style={s.drawerNavSub}>{item.sub}</Text>
                    </View>
                    <ChevronRight size={15} color={isActive ? C.caramel : C.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={s.divider} />

            <TouchableOpacity
              style={s.logoutBtn}
              onPress={handleLogout}
              disabled={loggingOut}
              activeOpacity={0.8}
            >
              {loggingOut ? (
                <ActivityIndicator color={C.danger} size="small" />
              ) : (
                <>
                  <LogOut size={16} color={C.danger} strokeWidth={2} style={{ marginRight: 6 }} />
                  <Text style={s.logoutText}>Log Out</Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </AppDrawerContext.Provider>
  );
}

const s = StyleSheet.create({
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.caramel,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: C.caramel,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarBtnText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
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
    paddingHorizontal: 18,
    shadowColor: '#000',
    shadowOffset: { width: -6, height: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 12,
    borderLeftWidth: 1,
    borderLeftColor: '#EEF0F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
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
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
  },
  largeAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: C.caramel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  largeAvatarText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 19,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  userHeaderInfo: {
    flex: 1,
    gap: 2,
  },
  userName: {
    fontFamily: 'Outfit-Bold',
    fontSize: 16.5,
    color: '#111625',
  },
  userUsername: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: '#7B8497',
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: C.caramelBg,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    marginTop: 2,
  },
  roleBadgeText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10.5,
    color: C.caramelText,
  },
  infoSection: {
    backgroundColor: '#F8F9FC',
    borderRadius: 12,
    padding: 10,
    gap: 6,
    marginBottom: 10,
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
    fontSize: 12,
    color: '#7B8497',
  },
  infoValue: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12,
    color: '#111625',
  },
  divider: {
    height: 1,
    backgroundColor: '#EEF0F6',
    marginBottom: 12,
  },
  drawerNavScroll: {
    flex: 1,
    marginBottom: 10,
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
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: '#F8F9FC',
    borderWidth: 1,
    borderColor: '#EEF0F6',
  },
  drawerNavItemActive: {
    backgroundColor: C.caramelBg,
    borderColor: C.caramelBorder,
  },
  drawerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerNavTitle: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13.5,
    color: '#111625',
  },
  drawerNavSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11,
    color: '#7B8497',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.dangerBg,
    borderRadius: 12,
    paddingVertical: 11,
  },
  logoutText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13.5,
    color: C.danger,
  },
});
