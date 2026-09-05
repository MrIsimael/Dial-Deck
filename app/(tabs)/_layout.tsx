import { Tabs } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { accent, colors, radius, shadows, spacing } from '../../theme';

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
        tabBarActiveTintColor: accent.peach as ColorValue,
        tabBarInactiveTintColor: colors.chromeTextDim as ColorValue,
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
          title: 'Vault',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={[styles.iconShelf, focused && styles.iconShelfActive]}>
              <TabIcon sfSymbol="lock.shield.fill" color={color} size={size} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Wishlist',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={[styles.iconShelf, focused && styles.iconShelfActive]}>
              <TabIcon sfSymbol="heart.fill" color={color} size={size} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.chromeSurface as ColorValue,
    borderTopWidth: 0,
    height: 78,
    paddingBottom: spacing.md,
    paddingTop: spacing.sm,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    boxShadow: shadows.chrome,
    overflow: 'visible',
    position: 'absolute',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  tabItem: {
    paddingVertical: 2,
  },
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
