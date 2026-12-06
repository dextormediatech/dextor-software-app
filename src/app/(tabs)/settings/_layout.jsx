import React, { useEffect, useState } from 'react';
import { Tabs, router } from 'expo-router';
import NestedBottomTabBar from '@/components/ui/NestedBottomTabBar';
import { HandHelping, Workflow } from 'lucide-react-native';
import { getUser } from '@/utils/storage';
import { hasPageAccess, getFirstAllowedRoute } from '@/constants/rbac';

const SETTINGS_TABS = [
  { permKey: 'settings_services', route: '/(tabs)/settings/services' },
  { permKey: 'settings_departments', route: '/(tabs)/settings/departments' },
];

export default function SettingsLayout() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getUser().then((u) => {
      if (u) {
        setUser(u);
        if (!hasPageAccess(u, 'settings_services')) {
          const first = getFirstAllowedRoute(u, SETTINGS_TABS);
          if (first) router.replace(first);
        }
      }
    });
  }, []);

  return (
    <Tabs
      initialRouteName="services"
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={(props) => <NestedBottomTabBar {...props} />}
    >
      <Tabs.Screen
        name="services"
        options={{
          title: 'Services',
          href: !user || hasPageAccess(user, 'settings_services') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <HandHelping size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />

      <Tabs.Screen
        name="departments"
        options={{
          title: 'Department',
          href: !user || hasPageAccess(user, 'settings_departments') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Workflow size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
    </Tabs>
  );
}
