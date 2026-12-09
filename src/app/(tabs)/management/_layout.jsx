import React, { useEffect, useState } from 'react';
import { Tabs, router } from 'expo-router';
import { Users, Handshake, Users2 } from 'lucide-react-native';
import NestedBottomTabBar from '@/components/ui/NestedBottomTabBar';
import { getUser } from '@/utils/storage';
import { hasPageAccess, getFirstAllowedRoute } from '@/constants/rbac';

const MANAGEMENT_TABS = [
  { permKey: 'employees', route: '/(tabs)/management/employees' },
  { permKey: 'clients', route: '/(tabs)/management/clients' },
  { permKey: 'leads', route: '/(tabs)/management/leads' },
];

export default function ManagementLayout() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getUser().then((u) => {
      if (u) {
        setUser(u);
        if (!hasPageAccess(u, 'employees')) {
          const first = getFirstAllowedRoute(u, MANAGEMENT_TABS);
          if (first) router.replace(first);
        }
      }
    });
  }, []);

  return (
    <Tabs
      initialRouteName="employees"
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={(props) => <NestedBottomTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen
        name="employees"
        options={{
          title: 'Team',
          href: !user || hasPageAccess(user, 'employees') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Users size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Clients',
          href: !user || hasPageAccess(user, 'clients') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Handshake size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="leads"
        options={{
          title: 'Leads',
          href: !user || hasPageAccess(user, 'leads') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Users2 size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
    </Tabs>
  );
}

