import { Tabs } from "expo-router";
import NestedBottomTabBar from '@/components/ui/NestedBottomTabBar';
import { HandHelping, Workflow } from "lucide-react-native";

export default function SettingsLayout() {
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
          tabBarIcon: ({ color, focused }) => (
            <HandHelping size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />

       <Tabs.Screen
        name="departments"
        options={{
          title: 'Department',
          tabBarIcon: ({ color, focused }) => (
            <Workflow size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
    </Tabs>
  );
}