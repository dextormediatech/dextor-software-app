import React, { useEffect, useState } from 'react';
import { Tabs, router } from 'expo-router';
import { FolderKanban, Wallet } from 'lucide-react-native';
import NestedBottomTabBar from '@/components/ui/NestedBottomTabBar';
import { getUser } from '@/utils/storage';
import { hasPageAccess, getFirstAllowedRoute } from '@/constants/rbac';

const PROJECT_TABS = [
  { permKey: 'projects', route: '/(tabs)/projects-hub/projects' },
  { permKey: 'project_costs', route: '/(tabs)/projects-hub/costs' },
];

export default function ProjectsHubLayout() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getUser().then((u) => {
      if (u) {
        setUser(u);
        if (!hasPageAccess(u, 'projects')) {
          const first = getFirstAllowedRoute(u, PROJECT_TABS);
          if (first) router.replace(first);
        }
      }
    });
  }, []);

  return (
    <Tabs
      initialRouteName="projects"
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={(props) => <NestedBottomTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen
        name="projects"
        options={{
          title: 'Projects',
          href: !user || hasPageAccess(user, 'projects') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <FolderKanban size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="costs"
        options={{
          title: 'Cost',
          href: !user || hasPageAccess(user, 'project_costs') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Wallet size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
    </Tabs>
  );
}
