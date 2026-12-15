import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { radius, spacing } from '../../theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none', height: 0 },
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Vault' }} />
      <Tabs.Screen name="wishlist" options={{ title: 'Wishlist' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconShelf: {
    padding: spacing.xs,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  iconShelfActive: {
    backgroundColor: 'rgba(255, 138, 61, 0.14)',
    transform: [{ scale: 1.08 }],
  },
});