import { Tabs, useRouter } from 'expo-router';
import { Archive, Heart, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function Header() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const horizontalPadding = Math.max(16, Math.min(28, width * 0.055));
  return <View style={[styles.header, { paddingTop: insets.top + 10, paddingHorizontal: horizontalPadding, minHeight: insets.top + 62 }]}><Text numberOfLines={1} style={styles.logo}>CROWN <Text style={styles.ampersand}>&</Text> VAULT</Text><Pressable accessibilityLabel="Add watch" style={styles.plus} onPress={() => router.push('/add-watch')}><Plus size={22} color="#ffffff" /></Pressable></View>;
}

export default function TabsLayout() {
  return <Tabs screenOptions={{ header: () => <Header />, tabBarActiveTintColor: '#ffffff', tabBarInactiveTintColor: '#737373', tabBarActiveBackgroundColor: '#1A1A1A', tabBarStyle: styles.tabBar, tabBarLabelStyle: styles.tabLabel, tabBarItemStyle: styles.tabItem, tabBarHideOnKeyboard: true }}><Tabs.Screen name="index" options={{ title: 'My Vault', tabBarIcon: ({ color, size }) => <Archive color={color} size={size} /> }} /><Tabs.Screen name="wishlist" options={{ title: 'Wishlist', tabBarIcon: ({ color, size }) => <Heart color={color} size={size} /> }} /></Tabs>;
}

const styles = StyleSheet.create({ header: { backgroundColor: '#F4F2EE', borderBottomWidth: 1, borderBottomColor: '#E5E2DC', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, logo: { color: '#1A1A1A', fontSize: 16, letterSpacing: 2.4, fontWeight: '800', flexShrink: 1 }, ampersand: { color: '#737373' }, plus: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center', marginLeft: 12 }, tabBar: { backgroundColor: '#FFFFFF', borderTopColor: '#E5E2DC', borderTopWidth: 1, height: 78, paddingTop: 8, paddingBottom: 10, paddingHorizontal: 8 }, tabLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 }, tabItem: { gap: 3, borderRadius: 999, marginHorizontal: 4, marginVertical: 5 }, });
