import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Archive,
  ArrowDownUp,
  ArrowRight,
  Battery,
  Check,
  ChevronDown,
  Folder,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Shirt,
  X,
} from 'lucide-react-native';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CreateCollectionModal } from '../../components/CreateCollectionModal';
import { useWatchContext } from '../../context/WatchContext';
import { Watch } from '../../lib/db';

const SORT_OPTIONS = ['Recently Added', 'Battery Status', 'Most Worn', 'Brand A-Z'] as const;
type SortOption = (typeof SORT_OPTIONS)[number];

const dayMs = 24 * 60 * 60 * 1000;

function batteryMonthsLeft(watch: Watch): number | null {
  const lastChange = watch.last_battery_change || (watch as any).lastBatteryChange;
  const estYears = watch.estimated_battery_years ?? (watch as any).estimatedBatteryYears ?? 3;
  if (!lastChange) return null;
  const changedAt = new Date(lastChange).getTime();
  if (Number.isNaN(changedAt)) return null;
  const expiration = changedAt + estYears * 365.25 * dayMs;
  return Math.floor((expiration - Date.now()) / (30.4375 * dayMs));
}

function WatchCard({
  watch,
  onPress,
  onWearToday,
  isJustWorn,
}: {
  watch: Watch;
  onPress: () => void;
  onWearToday: (id: string) => void;
  isJustWorn: boolean;
}) {
  const monthsLeft = batteryMonthsLeft(watch);
  const movement = (watch.movement_type || (watch as any).movementType || '').toLowerCase();
  const isMechanical = movement === 'automatic' || movement === 'manual';
  const showBattery = !isMechanical;

  let badgeStyle = styles.batteryGood;
  let badgeTextStyle = styles.batteryGoodText;
  let badgeIconColor = '#047857';
  let badgeText = 'BATTERY';

  if (monthsLeft !== null) {
    if (monthsLeft > 6) {
      badgeStyle = styles.batteryGood;
      badgeTextStyle = styles.batteryGoodText;
      badgeIconColor = '#047857';
      badgeText = `${monthsLeft} MO`;
    } else if (monthsLeft > 2) {
      badgeStyle = styles.batteryWarning;
      badgeTextStyle = styles.batteryWarningText;
      badgeIconColor = '#B45309';
      badgeText = `${monthsLeft} MO`;
    } else {
      badgeStyle = styles.batteryDanger;
      badgeTextStyle = styles.batteryDangerText;
      badgeIconColor = '#BE123C';
      badgeText = monthsLeft <= 0 ? 'REPLACE' : `${monthsLeft} MO`;
    }
  }

  const wearCount = watch.worn_count ?? (watch as any).wearCount ?? 0;

  return (
    <Pressable
      accessibilityLabel={`Open ${watch.brand} ${watch.model_name}`}
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.imageWrap}>
        {watch.image_uri ? (
          <Image source={{ uri: watch.image_uri }} style={styles.image} />
        ) : (
          <View style={styles.placeholder}>
            <Archive size={28} color="#A3A3A3" />
            <Text numberOfLines={1} style={styles.placeholderText}>
              NO PHOTO
            </Text>
          </View>
        )}

        {watch.colorway ? (
          <View style={styles.colorwayBadge}>
            <Palette size={10} color="#171717" />
            <Text numberOfLines={1} style={styles.colorwayBadgeText}>
              {watch.colorway}
            </Text>
          </View>
        ) : null}

        {showBattery && (
          <View style={[styles.batteryBadge, badgeStyle]}>
            <Battery size={12} color={badgeIconColor} />
            <Text numberOfLines={1} style={[styles.batteryBadgeText, badgeTextStyle]}>
              {badgeText}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.cardCopy}>
          <Text numberOfLines={1} style={styles.brand}>
            {watch.brand.toUpperCase()}
          </Text>
          <Text numberOfLines={2} style={styles.model}>
            {watch.model_name}
          </Text>
          <Text numberOfLines={1} style={styles.reference}>
            {watch.reference_number || 'Reference pending'}
          </Text>

          {watch.colorway ? (
            <View style={styles.colorwayPill}>
              <Text numberOfLines={1} style={styles.colorwayPillText}>
                {watch.colorway}
              </Text>
            </View>
          ) : null}

          <Text
            numberOfLines={1}
            style={[styles.wearCountText, isJustWorn && styles.wearCountTextActive]}
          >
            {isJustWorn ? 'Worn today!' : wearCount === 0 ? 'Not worn yet' : `Worn ${wearCount}×`}
          </Text>
        </View>
        <Pressable
          accessibilityLabel={`Wear ${watch.brand} ${watch.model_name} today`}
          style={[styles.wearButton, isJustWorn && styles.wearButtonSuccess]}
          onPress={(e) => {
            e.stopPropagation?.();
            onWearToday(watch.id);
          }}
        >
          {isJustWorn ? <Check size={15} color="#FFFFFF" /> : <Shirt size={15} color="#FFFFFF" />}
        </Pressable>
      </View>
    </Pressable>
  );
}

export default function VaultRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const horizontalPadding = Math.max(16, Math.min(28, width * 0.055));
  const numColumns = width >= 768 ? 3 : 2;

  const { ownedWatches, collections, createCollection, logWearToday, refreshWatches } =
    useWatchContext();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(params.category || 'All');

  useEffect(() => {
    if (params.category) {
      setSelectedCategory(params.category);
    }
  }, [params.category]);
  const [sortOption, setSortOption] = useState<SortOption>('Recently Added');
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [justWornId, setJustWornId] = useState<string | null>(null);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshWatches().catch(() => undefined);
    }, [refreshWatches])
  );

  const activeCollection = useMemo(() => {
    if (selectedCategory === 'All' || selectedCategory === 'All Watches') return null;
    return (
      collections.find(
        (c) => c.name.toLowerCase() === selectedCategory.toLowerCase() || c.id === selectedCategory
      ) || null
    );
  }, [collections, selectedCategory]);

  const collectionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const col of collections) {
      if (col.id === 'all' || col.name === 'All Watches') {
        counts[col.name] = ownedWatches.length;
      } else {
        counts[col.name] = ownedWatches.filter((w) => {
          if (w.collection_id === col.id) return true;
          if (
            col.id === 'casio-ga2100' &&
            ((w.brand || '').toLowerCase().includes('casio') ||
              (w.model_name || '').toLowerCase().includes('2100'))
          ) {
            return true;
          }
          if (
            col.id === 'vintage-divers' &&
            ((w.model_name || '').toLowerCase().includes('alpinist') ||
              (w.notes || '').toLowerCase().includes('diver'))
          ) {
            return true;
          }
          return false;
        }).length;
      }
    }
    return counts;
  }, [collections, ownedWatches]);

  const filteredWatches = useMemo(() => {
    let list = ownedWatches;

    if (selectedCategory !== 'All' && selectedCategory !== 'All Watches') {
      list = list.filter((watch) => {
        const col = collections.find(
          (c) => c.name.toLowerCase() === selectedCategory.toLowerCase() || c.id === selectedCategory
        );
        if (col && watch.collection_id === col.id) return true;
        if (watch.collection_id === selectedCategory) return true;

        const target = selectedCategory.toLowerCase();
        const w = watch as any;
        if (w.category && String(w.category).toLowerCase() === target) return true;
        if (w.subVault && String(w.subVault).toLowerCase() === target) return true;
        if (Array.isArray(w.tags) && w.tags.some((t: any) => String(t).toLowerCase() === target)) {
          return true;
        }

        if (
          target.includes('casio') &&
          ((watch.brand || '').toLowerCase().includes('casio') ||
            (watch.model_name || '').toLowerCase().includes('2100'))
        ) {
          return true;
        }
        if (
          target.includes('diver') &&
          ((watch.model_name || '').toLowerCase().includes('alpinist') ||
            (watch.notes || '').toLowerCase().includes('diver'))
        ) {
          return true;
        }
        return false;
      });
    }

    const query = searchQuery.trim().toLowerCase();
    if (query) {
      list = list.filter((watch) => {
        const brand = (watch.brand || '').toLowerCase();
        const model = (watch.model_name || (watch as any).modelName || '').toLowerCase();
        const ref = (watch.reference_number || (watch as any).referenceNumber || '').toLowerCase();
        const colorway = (watch.colorway || '').toLowerCase();
        return (
          brand.includes(query) ||
          model.includes(query) ||
          ref.includes(query) ||
          colorway.includes(query)
        );
      });
    }

    const sorted = [...list];
    if (sortOption === 'Battery Status') {
      sorted.sort((a, b) => {
        const monthsA = batteryMonthsLeft(a);
        const monthsB = batteryMonthsLeft(b);
        const urgentA = monthsA !== null && monthsA <= 2;
        const urgentB = monthsB !== null && monthsB <= 2;

        if (urgentA && !urgentB) return -1;
        if (!urgentA && urgentB) return 1;
        if (monthsA !== null && monthsB !== null) return monthsA - monthsB;
        if (monthsA !== null && monthsB === null) return -1;
        if (monthsA === null && monthsB !== null) return 1;
        return 0;
      });
    } else if (sortOption === 'Most Worn') {
      sorted.sort((a, b) => {
        const countA = a.worn_count ?? (a as any).wearCount ?? 0;
        const countB = b.worn_count ?? (b as any).wearCount ?? 0;
        return countB - countA;
      });
    } else if (sortOption === 'Brand A-Z') {
      sorted.sort((a, b) => (a.brand || '').localeCompare(b.brand || ''));
    } else {
      sorted.sort((a, b) => {
        const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return timeB - timeA;
      });
    }

    return sorted;
  }, [ownedWatches, selectedCategory, collections, searchQuery, sortOption]);

  const attentionCount = useMemo(() => {
    return ownedWatches.filter((watch) => {
      const m = (watch.movement_type || (watch as any).movementType || '').toLowerCase();
      if (m === 'automatic' || m === 'manual') return false;
      const months = batteryMonthsLeft(watch);
      return months !== null && months <= 2;
    }).length;
  }, [ownedWatches]);

  const handleWearToday = useCallback(
    async (id: string) => {
      setJustWornId(id);
      try {
        await logWearToday(id);
      } catch (err) {
        console.error('Failed to log wear today:', err);
      }
      setTimeout(() => {
        setJustWornId((curr) => (curr === id ? null : curr));
      }, 1500);
    },
    [logWearToday]
  );

  return (
    <View style={styles.screen}>
      <FlatList
        key={numColumns}
        data={filteredWatches}
        numColumns={numColumns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: insets.top + 16, paddingHorizontal: horizontalPadding },
        ]}
        columnWrapperStyle={styles.column}
        renderItem={({ item }) => (
          <WatchCard
            watch={item}
            isJustWorn={justWornId === item.id}
            onPress={() => router.push(`/watch/${item.id}`)}
            onWearToday={handleWearToday}
          />
        )}
        ListHeaderComponent={
          <>
            <View className="flex-row items-center justify-between mb-5" style={styles.greeting}>
              <View className="flex-1 min-w-0" style={styles.greetingCopy}>
                <Text
                  numberOfLines={1}
                  className="text-xs uppercase tracking-wider text-neutral-400 font-bold"
                  style={styles.caption}
                >
                  WELCOME BACK
                </Text>
                <Text
                  numberOfLines={1}
                  className="text-2xl font-bold text-neutral-900 mt-1"
                  style={styles.heading}
                >
                  My Collection
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Add watch"
                className="bg-neutral-900 w-10 h-10 rounded-full items-center justify-center ml-4"
                style={styles.addButton}
                onPress={() => router.push('/add-watch')}
              >
                <Plus size={20} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.searchBar}>
              <Search size={16} color="#737373" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search brand, model, reference, colorway..."
                placeholderTextColor="#A3A3A3"
                style={styles.searchInput}
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
              {searchQuery.length > 0 && (
                <Pressable
                  accessibilityLabel="Clear search"
                  onPress={() => setSearchQuery('')}
                  hitSlop={8}
                  style={styles.clearSearchButton}
                >
                  <X size={15} color="#737373" />
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filters}
            >
              {collections.map((col) => {
                const count = collectionCounts[col.name] ?? 0;
                const isSelected =
                  selectedCategory === col.name ||
                  (col.id === 'all' &&
                    (selectedCategory === 'All' || selectedCategory === 'All Watches'));
                return (
                  <Pressable
                    key={col.id}
                    onPress={() => setSelectedCategory(col.name)}
                    style={[styles.pill, isSelected && styles.pillActive]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[styles.pillText, isSelected && styles.pillTextActive]}
                    >
                      {`${col.name} (${count})`}
                    </Text>
                  </Pressable>
                );
              })}

              <Pressable
                accessibilityLabel="Create new collection"
                style={styles.newCollectionPill}
                onPress={() => setIsCollectionModalOpen(true)}
              >
                <Text numberOfLines={1} style={styles.newCollectionPillText}>
                  + New
                </Text>
              </Pressable>
            </ScrollView>

            {activeCollection && (
              <View style={styles.subCollectionCard}>
                <View style={styles.subCollectionTop}>
                  <View
                    style={[
                      styles.subCollectionIconCircle,
                      activeCollection.color
                        ? { backgroundColor: `${activeCollection.color}15` }
                        : null,
                    ]}
                  >
                    <Folder size={18} color={activeCollection.color || '#171717'} />
                  </View>
                  <View style={styles.subCollectionCopy}>
                    <Text numberOfLines={1} style={styles.subCollectionEyebrow}>
                      COLLECTION FOLDER
                    </Text>
                    <Text numberOfLines={1} style={styles.subCollectionTitle}>
                      {activeCollection.name}
                    </Text>
                    {activeCollection.description ? (
                      <Text numberOfLines={2} style={styles.subCollectionDesc}>
                        {activeCollection.description}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <View style={styles.subCollectionFooter}>
                  <Text style={styles.subCollectionCount}>
                    {filteredWatches.length} {filteredWatches.length === 1 ? 'Timepiece' : 'Timepieces'}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.sortRow}>
              <Text style={styles.resultsCount}>
                {filteredWatches.length} {filteredWatches.length === 1 ? 'timepiece' : 'timepieces'}
              </Text>
              <Pressable
                accessibilityLabel="Sort options"
                style={styles.sortTrigger}
                onPress={() => setSortModalVisible(true)}
              >
                <ArrowDownUp size={12} color="#525252" />
                <Text style={styles.sortTriggerText}>{sortOption}</Text>
                <ChevronDown size={12} color="#525252" />
              </Pressable>
            </View>
          </>
        }
        ListEmptyComponent={
          ownedWatches.length === 0 ? (
            <View
              className="border border-dashed border-neutral-300 rounded-2xl bg-neutral-50/50 p-8 items-center justify-center my-4"
              style={styles.empty}
            >
              <Archive size={32} color="#a3a3a3" />
              <Text
                numberOfLines={1}
                className="text-neutral-900 text-lg font-bold mt-3"
                style={styles.emptyTitle}
              >
                Your collection is waiting
              </Text>
              <Text
                numberOfLines={2}
                className="text-neutral-500 text-xs mt-1.5 text-center"
                style={styles.emptyText}
              >
                Add an owned watch to start your vault.
              </Text>
              <Pressable
                accessibilityLabel="Add your first watch"
                className="bg-neutral-900 rounded-full px-5 py-2.5 mt-4 items-center justify-center"
                style={styles.emptyAction}
                onPress={() => router.push('/add-watch')}
              >
                <Text
                  numberOfLines={1}
                  className="text-white text-xs font-bold tracking-wide"
                  style={styles.emptyActionText}
                >
                  Add Your First Watch
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.noResults}>
              <View style={styles.noResultsIconCircle}>
                <Search size={26} color="#A3A3A3" />
              </View>
              <Text numberOfLines={1} style={styles.noResultsTitle}>
                No watches match your search
              </Text>
              <Text numberOfLines={2} style={styles.noResultsText}>
                {searchQuery
                  ? `No timepieces found matching "${searchQuery}".`
                  : `No timepieces in "${selectedCategory}".`}
              </Text>
              <Pressable
                accessibilityLabel="Reset filters"
                style={styles.resetButton}
                onPress={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setSortOption('Recently Added');
                }}
              >
                <RotateCcw size={14} color="#171717" />
                <Text style={styles.resetButtonText}>Reset Filters</Text>
              </Pressable>
            </View>
          )
        }
        showsVerticalScrollIndicator={false}
      />

      <Modal
        visible={sortModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSortModalVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setSortModalVisible(false)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sort Timepieces</Text>
              <Pressable
                accessibilityLabel="Close sort modal"
                onPress={() => setSortModalVisible(false)}
                hitSlop={8}
              >
                <X size={20} color="#737373" />
              </Pressable>
            </View>
            <View style={styles.modalOptions}>
              {SORT_OPTIONS.map((option) => {
                const isSelected = sortOption === option;
                return (
                  <Pressable
                    key={option}
                    style={[styles.modalOptionItem, isSelected && styles.modalOptionItemActive]}
                    onPress={() => {
                      setSortOption(option);
                      setSortModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        isSelected && styles.modalOptionTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                    {isSelected && <Check size={18} color="#171717" />}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <CreateCollectionModal
        isOpen={isCollectionModalOpen}
        onClose={() => setIsCollectionModalOpen(false)}
        onCreate={async (name, description, color) => {
          await createCollection(name, description, color);
          setSelectedCategory(name);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F2EE' },
  listContent: { padding: 20, paddingBottom: 40 },
  greeting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  greetingCopy: { flex: 1, minWidth: 0 },
  caption: {
    color: '#a3a3a3',
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  heading: {
    color: '#171717',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#171717',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
  },
  healthCard: {
    backgroundColor: 'rgba(254, 243, 199, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.6)',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  healthIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(253, 230, 138, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  healthCopy: { flex: 1, minWidth: 0 },
  healthLabel: {
    color: '#78350F',
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '800',
  },
  healthText: {
    color: '#78350F',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 3,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  detailsText: {
    color: '#78350F',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E5E0',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#171717',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  clearSearchButton: {
    padding: 4,
  },
  filters: { gap: 8, paddingBottom: 14 },
  pill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E2DC',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
  },
  pillActive: { backgroundColor: '#1A1A1A', borderColor: '#1A1A1A' },
  pillText: { color: '#737373', fontSize: 12, fontWeight: '600' },
  pillTextActive: { color: '#FFFFFF' },
  newCollectionPill: {
    backgroundColor: '#EFECE6',
    borderWidth: 1,
    borderColor: '#DFDBD4',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newCollectionPillText: {
    color: '#171717',
    fontSize: 12,
    fontWeight: '700',
  },
  subCollectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E5E0',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
  },
  subCollectionTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  subCollectionIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F4F2EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subCollectionCopy: {
    flex: 1,
    minWidth: 0,
  },
  subCollectionEyebrow: {
    color: '#737373',
    fontSize: 9,
    letterSpacing: 1.4,
    fontWeight: '800',
  },
  subCollectionTitle: {
    color: '#171717',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2,
  },
  subCollectionDesc: {
    color: '#737373',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  subCollectionFooter: {
    borderTopWidth: 1,
    borderTopColor: '#F4F2EE',
    marginTop: 12,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subCollectionCount: {
    color: '#737373',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  resultsCount: {
    color: '#737373',
    fontSize: 12,
    fontWeight: '600',
  },
  sortTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E5E0',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  sortTriggerText: {
    color: '#171717',
    fontSize: 11,
    fontWeight: '600',
  },
  column: { gap: 12, marginBottom: 12 },
  card: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E5E0',
    borderRadius: 18,
    overflow: 'hidden',
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#F0EEEA',
    position: 'relative',
  },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  placeholderText: { color: '#A3A3A3', fontSize: 8, letterSpacing: 0.8 },
  colorwayBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: '#E5E2DC',
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '65%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  colorwayBadgeText: {
    color: '#171717',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  batteryBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: '75%',
  },
  batteryBadgeText: {
    fontSize: 8,
    fontWeight: '800',
  },
  batteryGood: { backgroundColor: '#D1FAE5', borderWidth: 1, borderColor: '#A7F3D0' },
  batteryGoodText: { color: '#047857' },
  batteryWarning: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#FDE68A' },
  batteryWarningText: { color: '#B45309' },
  batteryDanger: { backgroundColor: '#FFE4E6', borderWidth: 1, borderColor: '#FECDD3' },
  batteryDangerText: { color: '#BE123C' },
  cardFooter: { padding: 12, flexDirection: 'row', alignItems: 'flex-end', minHeight: 118 },
  cardCopy: { flex: 1, minWidth: 0 },
  brand: { color: '#737373', fontSize: 9, letterSpacing: 1.1, fontWeight: '800' },
  model: { color: '#1A1A1A', fontSize: 15, lineHeight: 19, fontWeight: '700', marginTop: 4 },
  reference: { color: '#A3A3A3', fontSize: 10, marginTop: 4 },
  colorwayPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#F4F2EE',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  colorwayPillText: {
    color: '#525252',
    fontSize: 9,
    fontWeight: '700',
  },
  wearCountText: {
    color: '#737373',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 6,
  },
  wearCountTextActive: {
    color: '#059669',
    fontWeight: '700',
  },
  wearButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  wearButtonSuccess: {
    backgroundColor: '#059669',
  },
  empty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#d4d4d4',
    borderRadius: 16,
    backgroundColor: 'rgba(250, 250, 250, 0.5)',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  emptyTitle: {
    color: '#171717',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 14,
  },
  emptyText: {
    color: '#737373',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },
  emptyAction: {
    backgroundColor: '#171717',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  noResults: {
    borderWidth: 1,
    borderColor: '#E8E5E0',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  noResultsIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F5F4F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  noResultsTitle: {
    color: '#171717',
    fontSize: 16,
    fontWeight: '700',
  },
  noResultsText: {
    color: '#737373',
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
    maxWidth: 240,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F4F2EE',
    borderWidth: 1,
    borderColor: '#E5E2DC',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginTop: 16,
  },
  resetButtonText: {
    color: '#171717',
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#171717',
    fontSize: 18,
    fontWeight: '700',
  },
  modalOptions: {
    gap: 8,
  },
  modalOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: '#F9F8F6',
  },
  modalOptionItemActive: {
    backgroundColor: '#EFECE6',
  },
  modalOptionText: {
    color: '#525252',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOptionTextActive: {
    color: '#171717',
    fontWeight: '700',
  },
});
