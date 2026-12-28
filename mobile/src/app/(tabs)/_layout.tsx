import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '../../components/ui';
import { colors, fonts } from '../../theme';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color, size }: { color: unknown; size: number }) => <Ionicons name={icon} size={size} color={color as string} />,
});

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarStyle: { height: 64 + bottom, paddingTop: 6, paddingBottom: bottom + 6 }, tabBarActiveTintColor: colors.green, tabBarInactiveTintColor: '#5F6E65', tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16 } }}>
      <Tabs.Screen name="index" options={tab('Home', 'home')} />
      <Tabs.Screen name="activity" options={tab('Activity', 'notifications')} />
      <Tabs.Screen name="profile" options={tab('Profile', 'person')} />
    </Tabs>
  );
}
