import React from 'react';
import { Tabs } from 'expo-router';
import { IndianRupee, AlertCircle, Users } from 'lucide-react-native';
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
          title: 'Revenue',
          tabBarIcon: ({ color, focused }) => (
            <IndianRupee size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'Outstanding',
          tabBarIcon: ({ color, focused }) => (
            <AlertCircle size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="client-report"
        options={{
          title: 'Clients',
          tabBarIcon: ({ color, focused }) => (
            <Users size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
    </Tabs>
  );
}
