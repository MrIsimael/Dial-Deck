import { Tabs } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet, View, ColorValue } from 'react-native';
import { colors } from '../../theme/colors';

const blurhash =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

function TabIcon({ sfSymbol, color, size }: { sfSymbol: string; color: ColorValue; size?: number }) {
  return (
    <View style={{ width: size ?? 24, height: size ?? 24 }}>
      <Image
        source={`sf:${sfSymbol}`}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        tintColor={color as string}
        placeholder={blurhash}
      />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.label,
        tabBarInactiveTintColor: colors.tertiaryLabel,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'My Vault',
          tabBarIcon: ({ color, size }) => (
            <TabIcon sfSymbol="lock.shield.fill" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Wishlist',
          tabBarIcon: ({ color, size }) => (
            <TabIcon sfSymbol="heart.fill" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.systemBackground,
    borderTopWidth: 0.5,
    borderTopColor: colors.separator,
    height: 64,
    paddingBottom: 8,
    paddingTop: 6,
    boxShadow: '0 -1px 3px rgba(0, 0, 0, 0.04)',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  tabItem: {
    paddingVertical: 4,
  },
});
