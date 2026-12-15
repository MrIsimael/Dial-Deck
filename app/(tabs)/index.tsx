import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

const FILTERS = ['All', 'Chrono', 'Dress', 'Diver'] as const;

type Filter = (typeof FILTERS)[number];

type BrandCard = {
  name: string;
  count: number;
  color: string;
  icon: 'casio' | 'rolex' | 'tissot' | 'seiko';
};

const BRAND_CARDS: BrandCard[] = [
  { name: 'CASIO', count: 3, color: '#8BB896', icon: 'casio' },
  { name: 'ROLEX', count: 4, color: '#1E1E1E', icon: 'rolex' },
  { name: 'TISSOT', count: 2, color: '#D94E3B', icon: 'tissot' },
  { name: 'SEIKO', count: 5, color: '#432824', icon: 'seiko' },
];

function HeaderWatchIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
      <Circle cx={9} cy={9} r={5.5} stroke="#FFFFFF" strokeWidth={1.4} />
      <Path d="M7 3.5h4l1 2H6l1-2ZM6 12.5h6l-1 2H7l-1-2Z" fill="#FFFFFF" />
      <Line x1={9} y1={5.8} x2={9} y2={9} stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" />
      <Line x1={9} y1={9} x2={11.5} y2={10.2} stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" />
    </Svg>
  );
}

function SearchIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx={10.5} cy={10.5} r={6.5} stroke="#FFFFFF" strokeWidth={1.8} />
      <Line x1={15.2} y1={15.2} x2={20.5} y2={20.5} stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function FilterIcon() {
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
      <Line x1={4} y1={7} x2={24} y2={7} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="square" />
      <Line x1={4} y1={14} x2={19} y2={14} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="square" />
      <Line x1={4} y1={21} x2={14} y2={21} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="square" />
    </Svg>
  );
}

function CasioIcon() {
  return (
    <Svg width={46} height={46} viewBox="0 0 44 44" fill="none">
      <Path d="M15 8h14l3 3v22l-3 3H15l-3-3V11l3-3Z" stroke="rgba(255,255,255,0.75)" strokeWidth={1.6} />
      <Rect x={16} y={12} width={12} height={12} rx={1} stroke="rgba(255,255,255,0.75)" strokeWidth={1.4} />
      <Rect x={18} y={26} width={8} height={6} rx={1} stroke="rgba(255,255,255,0.75)" strokeWidth={1.2} />
      <Circle cx={32} cy={15} r={2} stroke="rgba(255,255,255,0.75)" strokeWidth={1.2} />
    </Svg>
  );
}

function RolexIcon() {
  return (
    <Svg width={46} height={46} viewBox="0 0 44 44" fill="none">
      <Circle cx={22} cy={24} r={11} stroke="rgba(255,255,255,0.75)" strokeWidth={1.6} />
      <Path d="M15 13h14l3 4H12l3-4ZM15 35h14l3-4H12l3 4Z" stroke="rgba(255,255,255,0.75)" strokeWidth={1.4} />
      <Path d="M22 16v8l5 3" stroke="rgba(255,255,255,0.75)" strokeWidth={1.4} strokeLinecap="round" />
      <Circle cx={22} cy={24} r={1.5} fill="rgba(255,255,255,0.75)" />
      <Rect x={19} y={3} width={6} height={8} rx={1} stroke="rgba(255,255,255,0.75)" strokeWidth={1.3} />
    </Svg>
  );
}

function TissotIcon() {
  return (
    <Svg width={46} height={46} viewBox="0 0 44 44" fill="none">
      <Circle cx={22} cy={22} r={12} stroke="rgba(255,255,255,0.75)" strokeWidth={1.6} />
      <Rect x={18} y={7} width={8} height={4} rx={1} stroke="rgba(255,255,255,0.75)" strokeWidth={1.3} />
      <Rect x={18} y={33} width={8} height={4} rx={1} stroke="rgba(255,255,255,0.75)" strokeWidth={1.3} />
      <Path d="M22 13v9l6 3" stroke="rgba(255,255,255,0.75)" strokeWidth={1.4} strokeLinecap="round" />
      <Circle cx={22} cy={22} r={1.2} fill="rgba(255,255,255,0.75)" />
    </Svg>
  );
}

function SeikoIcon() {
  return (
    <Svg width={46} height={46} viewBox="0 0 44 44" fill="none">
      <Circle cx={22} cy={23} r={11} stroke="rgba(255,255,255,0.75)" strokeWidth={1.6} />
      <Path d="M14 12h16l3 5H11l3-5ZM14 34h16l3-5H11l3 5Z" stroke="rgba(255,255,255,0.75)" strokeWidth={1.3} />
      <Circle cx={22} cy={23} r={7} stroke="rgba(255,255,255,0.75)" strokeWidth={1} />
      <Path d="M22 16v7l5 3M31 20l3-2M31 26l3 2" stroke="rgba(255,255,255,0.75)" strokeWidth={1.3} strokeLinecap="round" />
    </Svg>
  );
}

function BrandIcon({ name }: { name: BrandCard['icon'] }) {
  if (name === 'casio') return <CasioIcon />;
  if (name === 'rolex') return <RolexIcon />;
  if (name === 'tissot') return <TissotIcon />;
  return <SeikoIcon />;
}

function NavWatchIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={6} stroke="#8BB896" strokeWidth={1.7} />
      <Path d="M9.5 4h5l1.2 2.5h-7.4L9.5 4ZM9.5 20h5l1.2-2.5h-7.4L9.5 20Z" stroke="#8BB896" strokeWidth={1.3} />
      <Path d="M12 8.5V12l3 1.7" stroke="#8BB896" strokeWidth={1.4} strokeLinecap="round" />
    </Svg>
  );
}

function DocumentIcon() {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
      <Path d="M6 3.5h8l4 4v13H6v-17Z" stroke="#8E8E8E" strokeWidth={1.6} strokeLinejoin="round" />
      <Path d="M14 3.5v4h4M9 11h6M9 15h6" stroke="#8E8E8E" strokeWidth={1.4} strokeLinecap="round" />
    </Svg>
  );
}

function BookmarkIcon() {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
      <Path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8v-17Z" stroke="#8E8E8E" strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

function BookIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Rect
        x={5.5}
        y={3.5}
        width={13}
        height={17}
        rx={2.5}
        stroke="#8E8E8E"
        strokeWidth={1.6}
      />
      <Line
        x1={5.5}
        y1={16.5}
        x2={18.5}
        y2={16.5}
        stroke="#8E8E8E"
        strokeWidth={1.5}
      />
    </Svg>
  );
}

function PlusIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Line
        x1={12}
        y1={5}
        x2={12}
        y2={19}
        stroke="#1C1C1C"
        strokeWidth={2.1}
        strokeLinecap="round"
      />
      <Line
        x1={5}
        y1={12}
        x2={19}
        y2={12}
        stroke="#1C1C1C"
        strokeWidth={2.1}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function VaultRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState<Filter>('All');

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.wordmarkRow}>
          <HeaderWatchIcon />
          <Text style={styles.wordmark}>Dial Deck</Text>
        </View>
        <Pressable accessibilityLabel="Search" style={styles.searchButton}>
          <SearchIcon />
        </Pressable>
      </View>

      <View style={styles.filterRow}>
        <FilterIcon />
        {FILTERS.map((filter) => (
          <Pressable
            key={filter}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeFilter === filter }}
            onPress={() => setActiveFilter(filter)}
            style={[
              styles.filterPill,
              activeFilter === filter ? styles.filterPillActive : styles.filterPillInactive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === filter ? styles.filterTextActive : styles.filterTextInactive,
              ]}
            >
              {filter}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.cardStack}>
        {BRAND_CARDS.map((card, index) => {
          const isLast = index === BRAND_CARDS.length - 1;
          return (
            <Pressable
              key={card.name}
              accessibilityLabel={`${card.name}, ${card.count} timepieces`}
              onPress={() => router.push({ pathname: '/(tabs)', params: { brand: card.name } })}
              style={[
                styles.brandCard,
                { backgroundColor: card.color },
                index > 0 && styles.overlapCard,
                isLast && styles.lastCard,
              ]}
            >
              <View>
                <Text style={styles.brandName}>{card.name}</Text>
                <Text style={styles.timepieceCount}>{card.count} Timepieces</Text>
              </View>
              <BrandIcon name={card.icon} />
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.bottomNavigation, { bottom: Math.max(insets.bottom, 16) + 6 }]}>
        <View style={styles.dock}>
          <Pressable accessibilityLabel="Watch collection" style={styles.navItem}>
            <NavWatchIcon />
            <View style={styles.activeDot} />
          </Pressable>
          <Pressable
            accessibilityLabel="Documents"
            style={styles.navItem}
            onPress={() => router.push('/(tabs)/wishlist')}
          >
            <DocumentIcon />
          </Pressable>
          <Pressable
            accessibilityLabel="Wishlist"
            style={styles.navItem}
            onPress={() => router.push('/(tabs)/wishlist')}
          >
            <BookmarkIcon />
          </Pressable>
          <Pressable accessibilityLabel="Glossary" style={styles.navItem}>
            <BookIcon />
          </Pressable>
        </View>

        <Pressable
          accessibilityLabel="Add watch"
          onPress={() => router.push('/add-watch')}
          style={({ pressed }) => [styles.fabHitbox, pressed && styles.fabPressed]}
        >
          <View style={styles.fabCircle}>
            <PlusIcon />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#1C1C1C',
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordmark: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
  },
  searchButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    minHeight: 36,
    marginTop: 18,
    marginBottom: 22,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  filterPill: {
    minHeight: 35,
    borderRadius: 999,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: '#8BB896',
  },
  filterPillInactive: {
    backgroundColor: '#2C2C2C',
  },
  filterText: {
    fontSize: 13.5,
  },
  filterTextActive: {
    color: '#1C1C1C',
    fontWeight: '600',
  },
  filterTextInactive: {
    color: '#A3A3A3',
    fontWeight: '500',
  },
  cardStack: {
    flex: 1,
    width: '100%',
  },
  brandCard: {
    width: '100%',
    height: 178,
    paddingHorizontal: 24,
    paddingTop: 30,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  overlapCard: {
    marginTop: -18,
  },
  lastCard: {
    flex: 1,
    paddingBottom: 96,
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  timepieceCount: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 14.5,
    fontWeight: '500',
  },
  bottomNavigation: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dock: {
    flex: 1,
    height: 54,
    borderRadius: 27,
    paddingHorizontal: 10,
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    elevation: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  navItem: {
    width: 44,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    position: 'absolute',
    bottom: 8,
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#8BB896',
  },
  fabHitbox: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#8BB896',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  fabPressed: {
    opacity: 0.85,
  },
});