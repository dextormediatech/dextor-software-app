import React from 'react';
import { Tabs } from 'expo-router';
import { TrendingUp, Users } from 'lucide-react-native';
import NestedBottomTabBar from '@/components/ui/NestedBottomTabBar';

export default function ReportsLayout() {
  return (
    <Tabs
      initialRouteName="sales"
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={(props) => <NestedBottomTabBar {...props} />}
    >
      <Tabs.Screen
        name="sales"
        options={{
          title: 'Sales',
          tabBarIcon: ({ color, focused }) => (
            <TrendingUp size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Clients',
          tabBarIcon: ({ color, focused }) => (
            <Users size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
    </Tabs>
  );
}
