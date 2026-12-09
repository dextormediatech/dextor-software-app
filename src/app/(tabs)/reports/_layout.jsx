import React, { useEffect, useState } from 'react';
import { Tabs, router } from 'expo-router';
import { IndianRupee, AlertCircle, Users, TrendingUp } from 'lucide-react-native';
import NestedBottomTabBar from '@/components/ui/NestedBottomTabBar';
import { getUser } from '@/utils/storage';
import { hasPageAccess, getFirstAllowedRoute } from '@/constants/rbac';

const REPORT_TABS = [
  { permKey: 'reports_sales', route: '/(tabs)/reports/sales' },
  { permKey: 'reports_clients', route: '/(tabs)/reports/clients' },
  { permKey: 'reports_client_report', route: '/(tabs)/reports/client-report' },
  { permKey: 'reports_project_margins', route: '/(tabs)/reports/project-margins' },
];

export default function ReportsLayout() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getUser().then((u) => {
      if (u) {
        setUser(u);
        if (!hasPageAccess(u, 'reports_sales')) {
          const first = getFirstAllowedRoute(u, REPORT_TABS);
          if (first) router.replace(first);
        }
      }
    });
  }, []);

  return (
    <Tabs
      initialRouteName="sales"
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={(props) => <NestedBottomTabBar {...props} />}
    >
      <Tabs.Screen
        name="sales"
        options={{
          title: 'Revenue',
          href: !user || hasPageAccess(user, 'reports_sales') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <IndianRupee size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Outstanding',
          href: !user || hasPageAccess(user, 'reports_clients') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <AlertCircle size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="client-report"
        options={{
          title: 'Clients',
          href: !user || hasPageAccess(user, 'reports_client_report') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Users size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="project-margins"
        options={{
          title: 'Margins',
          href: !user || hasPageAccess(user, 'reports_project_margins') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <TrendingUp size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
    </Tabs>
  );
}
