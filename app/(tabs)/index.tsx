import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Image as ExpoImage } from 'expo-image';
import {
  Archive,
  ArrowDownUp,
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
import { CreateCollectionModal } from '../../components/CreateCollectionModal';
import { useWatchContext } from '../../context/WatchContext';
import { Watch } from '../../lib/db';
import { colors, battery as batteryColors } from '../../theme/colors';

const SORT_OPTIONS = ['Recently Added', 'Battery Status', 'Most Worn', 'Brand A-Z'] as const;
type SortOption = (typeof SORT_OPTIONS)[number];

const dayMs = 24 * 60 * 60 * 1000;

const blurhash =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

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

  let badgeBg = batteryColors.goodBg;
  let badgeBorder = batteryColors.goodBorder;
  let badgeTextColor = batteryColors.goodText;
  let badgeIconColor = batteryColors.goodText;
  let badgeText = 'BATTERY';

  if (monthsLeft !== null) {
    if (monthsLeft > 6) {
      badgeBg = batteryColors.goodBg;
      badgeBorder = batteryColors.goodBorder;
      badgeTextColor = batteryColors.goodText;
      badgeIconColor = batteryColors.goodText;
      badgeText = `${monthsLeft} MO`;
    } else if (monthsLeft > 2) {
      badgeBg = batteryColors.warningBg;
      badgeBorder = batteryColors.warningBorder;
      badgeTextColor = batteryColors.warningText;
      badgeIconColor = batteryColors.warningText;
      badgeText = `${monthsLeft} MO`;
    } else {
      badgeBg = batteryColors.dangerBg;
      badgeBorder = batteryColors.dangerBorder;
      badgeTextColor = batteryColors.dangerText;
      badgeIconColor = batteryColors.dangerText;
      badgeText = monthsLeft <= 0 ? 'REPLACE' : `${monthsLeft} MO`;
    }
  }

  const wearCount = watch.worn_count ?? (watch as any).wearCount ?? 0;

  return (
    <Pressable
      accessibilityLabel={`Open ${watch.brand} ${watch.model_name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.imageWrap}>
        {watch.image_uri ? (
          <ExpoImage
            source={{ uri: watch.image_uri }}
            style={styles.image}
            contentFit="cover"
            placeholder={blurhash}
            transition={200}
          />
        ) : (
          <View style={styles.placeholder}>
            <Archive size={28} color={colors.tertiaryLabel} />
            <Text numberOfLines={1} style={styles.placeholderText}>
              NO PHOTO
            </Text>
          </View>
        )}

        {watch.colorway ? (
          <View style={styles.colorwayBadge}>
            <Palette size={10} color={colors.label} />
            <Text numberOfLines={1} style={styles.colorwayBadgeText}>
              {watch.colorway}
            </Text>
          </View>
        ) : null}

        {showBattery && (
          <View style={[styles.batteryBadge, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
            <Battery size={12} color={badgeIconColor} />
            <Text numberOfLines={1} style={[styles.batteryBadgeText, { color: badgeTextColor }]}>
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
          <Text numberOfLines={2} style={styles.model} selectable>
            {watch.model_name}
          </Text>
          <Text numberOfLines={1} style={styles.reference} selectable>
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
        try {
          const Haptics = require('expo-haptics');
          Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle?.Light);
        } catch {}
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
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.listContent,
          { paddingHorizontal: horizontalPadding },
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
          <View style={{ paddingTop: 16, marginBottom: 4 }}>
            <View style={styles.greeting}>
              <View style={styles.greetingCopy}>
                <Text
                  numberOfLines={1}
                  style={styles.caption}
                >
                  WELCOME BACK
                </Text>
                <Text
                  numberOfLines={1}
                  style={styles.heading}
                >
                  My Collection
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Add watch"
                style={styles.addButton}
                onPress={() => router.push('/add-watch')}
              >
                <Plus size={20} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={styles.searchBar}>
              <Search size={16} color={colors.secondaryLabel} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search brand, model, reference, colorway..."
                placeholderTextColor={colors.tertiaryLabel}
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
                  <X size={15} color={colors.secondaryLabel} />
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
                    <Folder size={18} color={activeCollection.color || colors.label} />
                  </View>
                  <View style={styles.subCollectionCopy}>
                    <Text numberOfLines={1} style={styles.subCollectionEyebrow}>
                      COLLECTION FOLDER
                    </Text>
                    <Text numberOfLines={1} style={styles.subCollectionTitle} selectable>
                      {activeCollection.name}
                    </Text>
                    {activeCollection.description ? (
                      <Text numberOfLines={2} style={styles.subCollectionDesc} selectable>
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
                <ArrowDownUp size={12} color={colors.secondaryLabel} />
                <Text style={styles.sortTriggerText}>{sortOption}</Text>
                <ChevronDown size={12} color={colors.secondaryLabel} />
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          ownedWatches.length === 0 ? (
            <View style={styles.empty}>
              <Archive size={32} color={colors.tertiaryLabel} />
              <Text numberOfLines={1} style={styles.emptyTitle}>
                Your collection is waiting
              </Text>
              <Text numberOfLines={2} style={styles.emptyText}>
                Add an owned watch to start your vault.
              </Text>
              <Pressable
                accessibilityLabel="Add your first watch"
                style={styles.emptyAction}
                onPress={() => router.push('/add-watch')}
              >
                <Text numberOfLines={1} style={styles.emptyActionText}>
                  Add Your First Watch
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.noResults}>
              <View style={styles.noResultsIconCircle}>
                <Search size={26} color={colors.tertiaryLabel} />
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
                <RotateCcw size={14} color={colors.label} />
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
                <X size={20} color={colors.secondaryLabel} />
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
                    {isSelected && <Check size={18} color={colors.label} />}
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
  screen: { flex: 1, backgroundColor: colors.groupedBackground },
  listContent: { paddingBottom: 40 },
  greeting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  greetingCopy: { flex: 1, minWidth: 0 },
  caption: {
    color: colors.tertiaryLabel,
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  heading: {
    color: colors.label,
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.label,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
    borderCurve: 'continuous',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.systemBackground,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 16,
    borderCurve: 'continuous',
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.label,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  clearSearchButton: {
    padding: 4,
  },
  filters: { gap: 8, paddingBottom: 14 },
  pill: {
    backgroundColor: colors.systemBackground,
    borderWidth: 1,
    borderColor: colors.systemFill,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    borderCurve: 'continuous',
  },
  pillActive: { backgroundColor: colors.label, borderColor: colors.label },
  pillText: { color: colors.secondaryLabel, fontSize: 12, fontWeight: '600' },
  pillTextActive: { color: colors.systemBackground },
  newCollectionPill: {
    backgroundColor: colors.secondarySystemFill,
    borderWidth: 1,
    borderColor: colors.systemFill,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newCollectionPillText: {
    color: colors.label,
    fontSize: 12,
    fontWeight: '700',
  },
  subCollectionCard: {
    backgroundColor: colors.systemBackground,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderCurve: 'continuous',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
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
    backgroundColor: colors.secondarySystemBackground,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  subCollectionCopy: {
    flex: 1,
    minWidth: 0,
  },
  subCollectionEyebrow: {
    color: colors.secondaryLabel,
    fontSize: 9,
    letterSpacing: 1.4,
    fontWeight: '800',
  },
  subCollectionTitle: {
    color: colors.label,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2,
  },
  subCollectionDesc: {
    color: colors.secondaryLabel,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  subCollectionFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.secondarySystemBackground,
    marginTop: 12,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subCollectionCount: {
    color: colors.secondaryLabel,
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
    color: colors.secondaryLabel,
    fontSize: 12,
    fontWeight: '600',
  },
  sortTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.systemBackground,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderCurve: 'continuous',
  },
  sortTriggerText: {
    color: colors.label,
    fontSize: 11,
    fontWeight: '600',
  },
  column: { gap: 12, marginBottom: 12 },
  card: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.systemBackground,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: 18,
    overflow: 'hidden',
    borderCurve: 'continuous',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  cardPressed: {
    opacity: 0.92,
    backgroundColor: colors.tertiarySystemBackground,
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.secondarySystemFill,
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  placeholderText: { color: colors.tertiaryLabel, fontSize: 8, letterSpacing: 0.8 },
  colorwayBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: colors.systemFill,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '65%',
    borderCurve: 'continuous',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
  },
  colorwayBadgeText: {
    color: colors.label,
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
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: '75%',
    borderCurve: 'continuous',
  },
  batteryBadgeText: {
    fontSize: 8,
    fontWeight: '800',
  },
  cardFooter: { padding: 12, flexDirection: 'row', alignItems: 'flex-end', minHeight: 118 },
  cardCopy: { flex: 1, minWidth: 0 },
  brand: { color: colors.secondaryLabel, fontSize: 9, letterSpacing: 1.1, fontWeight: '800' },
  model: { color: colors.label, fontSize: 15, lineHeight: 19, fontWeight: '700', marginTop: 4 },
  reference: { color: colors.tertiaryLabel, fontSize: 10, marginTop: 4 },
  colorwayPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
    borderCurve: 'continuous',
  },
  colorwayPillText: {
    color: colors.secondaryLabel,
    fontSize: 9,
    fontWeight: '700',
  },
  wearCountText: {
    color: colors.secondaryLabel,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 6,
  },
  wearCountTextActive: {
    color: colors.systemGreen,
    fontWeight: '700',
  },
  wearButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.label,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    borderCurve: 'continuous',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.1)',
  },
  wearButtonSuccess: {
    backgroundColor: colors.systemGreen,
  },
  empty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.systemFill,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    borderCurve: 'continuous',
  },
  emptyTitle: {
    color: colors.label,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 14,
  },
  emptyText: {
    color: colors.secondaryLabel,
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },
  emptyAction: {
    backgroundColor: colors.label,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
    boxShadow: '0 2px 5px rgba(0, 0, 0, 0.12)',
  },
  emptyActionText: {
    color: colors.systemBackground,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  noResults: {
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: 16,
    backgroundColor: colors.systemBackground,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
    borderCurve: 'continuous',
  },
  noResultsIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.secondarySystemBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderCurve: 'continuous',
  },
  noResultsTitle: {
    color: colors.label,
    fontSize: 16,
    fontWeight: '700',
  },
  noResultsText: {
    color: colors.secondaryLabel,
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
    maxWidth: 240,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.secondarySystemBackground,
    borderWidth: 1,
    borderColor: colors.systemFill,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginTop: 16,
    borderCurve: 'continuous',
  },
  resetButtonText: {
    color: colors.label,
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.systemBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 36,
    borderCurve: 'continuous',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    color: colors.label,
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
    backgroundColor: colors.tertiarySystemBackground,
    borderCurve: 'continuous',
  },
  modalOptionItemActive: {
    backgroundColor: colors.secondarySystemFill,
  },
  modalOptionText: {
    color: colors.secondaryLabel,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOptionTextActive: {
    color: colors.label,
    fontWeight: '700',
  },
});
