import React, { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Handshake,
  LayoutDashboard,
  Users,
  FileText,
  BarChart3,
  Settings,
} from 'lucide-react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { getUser } from '@/utils/storage';
import { hasPageAccess } from '@/constants/rbac';
import { registerForPushNotificationsAsync } from '@/utils/pushRegistration';

const C = {
  active: '#111625',
  inactive: '#94A3B8',
  bg: '#FFFFFF',
  border: '#EEF0F6',
};

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 8);
  const tabHeight = 56 + bottomPadding;
  const [user, setUser] = useState(null);

  useEffect(() => {
    getUser().then((u) => {
      if (u) {
        setUser(u);
        registerForPushNotificationsAsync();
      }
    });
  }, []);

  const [fontsLoaded, fontError] = useFonts({
    'Outfit-Regular': require('../../../assets/fonts/Outfit-Regular.ttf'),
    'Outfit-Medium': require('../../../assets/fonts/Outfit-Medium.ttf'),
    'Outfit-SemiBold': require('../../../assets/fonts/Outfit-SemiBold.ttf'),
    'Outfit-Bold': require('../../../assets/fonts/Outfit-Bold.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => { });
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <LayoutDashboard size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="employees"
        options={{
          title: 'Team',
          href: hasPageAccess(user, 'employees') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Users size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Clients',
          href: hasPageAccess(user, 'clients') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Handshake size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="documentation"
        options={{
          title: 'Docs',
          href: hasPageAccess(user, 'documentation') ? undefined : null,
          tabBarStyle: { display: 'none' },
          tabBarIcon: ({ color, focused }) => (
            <FileText size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
          href: hasPageAccess(user, 'reports') ? undefined : null,
          tabBarStyle: { display: 'none' },
          tabBarIcon: ({ color, focused }) => (
            <BarChart3 size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          href: hasPageAccess(user, 'settings') ? undefined : null,
          tabBarStyle: { display: 'none' },
          tabBarIcon: ({ color, focused }) => (
            <Settings size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="bills"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="projects-hub"
        options={{
          href:
            hasPageAccess(user, 'projects') || hasPageAccess(user, 'project_costs')
              ? undefined
              : null,
          tabBarStyle: { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="management"
        options={{
          href:
            hasPageAccess(user, 'employees') ||
            hasPageAccess(user, 'clients') ||
            hasPageAccess(user, 'leads')
              ? undefined
              : null,
          tabBarStyle: { display: 'none' },
        }}
      />
    </Tabs>
  );
}
