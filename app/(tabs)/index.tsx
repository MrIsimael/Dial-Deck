import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Archive,
  ArrowDownUp,
  Check,
  ChevronDown,
  Folder,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react-native';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type ColorValue,
} from 'react-native';
import { CreateCollectionModal } from '../../components/CreateCollectionModal';
import { WatchImageCard, batteryMonthsLeft } from '../../components/WatchImageCard';
import {
  Button,
  EmptyState,
  ThemedText,
} from '../../components';
import { useWatchContext } from '../../context/WatchContext';
import {
  accent,
  battery as batteryColors,
  colors,
  motion,
  radius,
  shadows,
  spacing,
} from '../../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SORT_OPTIONS = ['Recently Added', 'Battery Status', 'Most Worn', 'Brand A-Z'] as const;
type SortOption = (typeof SORT_OPTIONS)[number];

export default function VaultRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const horizontalPadding = Math.max(spacing.lg, Math.min(spacing.xxxl, width * 0.06));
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
        } catch {
          /* haptics optional */
        }
        await logWearToday(id);
      } catch (err) {
        console.error('Failed to log wear today:', err);
      }
      setTimeout(() => {
        setJustWornId((curr) => (curr === id ? null : curr));
      }, motion.base * 6);
    },
    [logWearToday]
  );

  const totalValue = useMemo(
    () => ownedWatches.reduce((s, w) => s + (w.purchase_price ?? 0), 0),
    [ownedWatches]
  );
  const totalWornThisWeek = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return ownedWatches.reduce((s, w) => {
      const dates = (w as any).wornDates as string[] | undefined;
      if (!dates) return s;
      return s + dates.filter((d) => new Date(d).getTime() >= weekAgo).length;
    }, 0);
  }, [ownedWatches]);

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
          { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + 160 },
        ]}
        columnWrapperStyle={styles.column}
        renderItem={({ item }) => (
          <WatchImageCard
            watch={item}
            isJustWorn={justWornId === item.id}
            onPress={() => router.push(`/watch/${item.id}`)}
            onWearToday={handleWearToday}
          />
        )}
        ListHeaderComponent={
          <View style={styles.headerRegion}>
            {/* PEACH CREAM BENTO HERO */}
            <View style={styles.greetingHero}>
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <ThemedText variant="micro" color="peach" style={styles.heroEyebrow}>
                    DIAL DECK · VAULT
                  </ThemedText>
                  <ThemedText variant="display" style={styles.heroTitle}>
                    My Collection
                  </ThemedText>
                </View>
              </View>

              {attentionCount > 0 ? (
                <View style={styles.attentionBanner}>
                  <View style={[styles.attentionDot, { backgroundColor: accent.rose as ColorValue }]} />
                  <ThemedText variant="body" style={styles.attentionText}>
                    {attentionCount} {attentionCount === 1 ? 'watch needs battery attention' : 'watches need battery attention'}
                  </ThemedText>
                </View>
              ) : null}

              {/* STAT BENDO — 3 chunky cards */}
              <View style={styles.heroStats}>
                <View style={[styles.heroStatCard, { backgroundColor: colors.surfacePrimary as ColorValue }]}>
                  <ThemedText variant="eyebrow" color="peach">
                    PIECES
                  </ThemedText>
                  <ThemedText variant="title1" style={{ marginTop: 4, color: colors.textPrimary as ColorValue }}>
                    {String(ownedWatches.length).padStart(2, '0')}
                  </ThemedText>
                </View>
                <View style={[styles.heroStatCard, { backgroundColor: '#FFF1E0' as ColorValue }]}>
                  <ThemedText variant="eyebrow" color="peach">
                    TOTAL VALUE
                  </ThemedText>
                  <ThemedText variant="title1" style={{ marginTop: 4, color: colors.textPrimary as ColorValue }} selectable>
                    {totalValue > 0 ? `$${totalValue.toLocaleString()}` : '—'}
                  </ThemedText>
                </View>
                <View style={[styles.heroStatCard, { backgroundColor: accent.peach as ColorValue }]}>
                  <ThemedText variant="eyebrow" style={{ color: '#5C260A' as ColorValue }}>
                    WORN · 7D
                  </ThemedText>
                  <ThemedText variant="title1" style={{ marginTop: 4, color: '#FFFBF2' as ColorValue }}>
                    {String(totalWornThisWeek).padStart(2, '0')}
                  </ThemedText>
                </View>
              </View>
            </View>

            {/* SEARCH BAR */}
            <View style={styles.searchBar}>
              <View style={styles.searchIconWrap}>
                <Search size={18} color={accent.peach as ColorValue} />
              </View>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search brand, model, reference, colorway…"
                placeholderTextColor={colors.textTertiary as ColorValue}
                style={styles.searchInput}
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
              {searchQuery.length > 0 ? (
                <Pressable
                  accessibilityLabel="Clear search"
                  onPress={() => setSearchQuery('')}
                  hitSlop={8}
                  style={styles.clearSearchButton}
                >
                  <X size={16} color={colors.textSecondary as ColorValue} />
                </Pressable>
              ) : null}
            </View>

            {/* HORIZONTAL COLLECTION CHIPS */}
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
                    style={({ pressed }) => [
                      styles.pill,
                      isSelected && styles.pillActive,
                      pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
                    ]}
                  >
                    <ThemedText
                      variant="caption"
                      numberOfLines={1}
                      style={[styles.pillText, isSelected && styles.pillTextActive]}
                    >
                      {isSelected ? `${col.name}  ·  ${count}` : `${col.name} (${count})`}
                    </ThemedText>
                  </Pressable>
                );
              })}

              <Pressable
                accessibilityLabel="Create new collection"
                style={({ pressed }) => [
                  styles.newCollectionPill,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
                ]}
                onPress={() => setIsCollectionModalOpen(true)}
              >
                <View style={styles.newPillIconWrap}>
                  <Plus size={15} color={accent.peach as ColorValue} />
                </View>
                <ThemedText
                  variant="caption"
                  numberOfLines={1}
                  style={styles.newCollectionPillText}
                >
                  New Collection
                </ThemedText>
              </Pressable>
            </ScrollView>

            {/* ACTIVE COLLECTION SUB-CARD */}
            {activeCollection ? (
              <View style={styles.subCollectionCard}>
                <View style={styles.subCollectionTop}>
                  <View
                    style={[
                      styles.subCollectionIconCircle,
                      activeCollection.color
                        ? { backgroundColor: `${activeCollection.color}18` }
                        : undefined,
                    ]}
                  >
                    <Folder size={22} color={activeCollection.color ?? (accent.peach as ColorValue)} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <ThemedText variant="micro" color="tertiary">
                      COLLECTION
                    </ThemedText>
                    <ThemedText variant="title2" style={{ marginTop: 4 }} selectable>
                      {activeCollection.name}
                    </ThemedText>
                    {activeCollection.description ? (
                      <ThemedText variant="caption" style={{ marginTop: 6 }} selectable numberOfLines={2}>
                        {activeCollection.description}
                      </ThemedText>
                    ) : null}
                  </View>
                </View>
                <View style={styles.subCollectionFooter}>
                  <ThemedText variant="body" style={{ color: colors.textSecondary as ColorValue, fontWeight: '800' }}>
                    {filteredWatches.length}{' '}
                    {filteredWatches.length === 1 ? 'Timepiece' : 'Timepieces'}
                  </ThemedText>
                </View>
              </View>
            ) : null}

            {/* RESULTS + SORT */}
            <View style={styles.sortRow}>
              <ThemedText variant="headline" color="primary">
                {filteredWatches.length}{' '}
                {filteredWatches.length === 1 ? 'Timepiece' : 'Timepieces'}
              </ThemedText>
              <Pressable
                accessibilityLabel="Sort options"
                style={({ pressed }) => [styles.sortTrigger, pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] }]}
                onPress={() => setSortModalVisible(true)}
              >
                <View style={styles.sortIconWrap}>
                  <ArrowDownUp size={15} color={accent.peach as ColorValue} />
                </View>
                <ThemedText variant="caption" style={styles.sortTriggerText}>
                  {sortOption}
                </ThemedText>
                <ChevronDown size={15} color={colors.textSecondary as ColorValue} />
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          ownedWatches.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="Start your vault"
              description="Add an owned watch to start building your collection."
              action={{
                variant: 'primary',
                title: 'ADD YOUR FIRST WATCH',
                icon: Plus,
                size: 'md',
                onPress: () => router.push('/add-watch'),
              }}
              minHeight={380}
            />
          ) : (
            <View style={styles.noResults}>
              <View style={styles.noResultsIconCircle}>
                <Search size={32} color={accent.peach as ColorValue} />
              </View>
              <ThemedText variant="title1" style={{ textAlign: 'center' }}>
                No matches
              </ThemedText>
              <ThemedText variant="body" color="secondary" style={styles.noResultsText}>
                {searchQuery
                  ? `No timepieces found matching "${searchQuery}".`
                  : `No timepieces in "${selectedCategory}".`}
              </ThemedText>
              <Button
                variant="ink"
                size="md"
                icon={RotateCcw}
                title="Reset Filters"
                onPress={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setSortOption('Recently Added');
                }}
                style={{ marginTop: spacing.xxl }}
              />
            </View>
          )
        }
        showsVerticalScrollIndicator={false}
      />

      {/* FLOATING INK FAB */}
      <View style={[styles.floatingFabContainer, { bottom: insets.bottom + spacing.xl }]} pointerEvents="box-none">
        <Button
          variant="ink"
          size="lg"
          icon={Plus}
          title="Add Watch"
          onPress={() => router.push('/add-watch')}
          accessibilityLabel="Add a watch to your vault"
        />
      </View>

      {/* SORT MODAL */}
      <Modal
        visible={sortModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSortModalVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setSortModalVisible(false)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalGrabber} />
            <View style={styles.modalHeader}>
              <ThemedText variant="title2">Sort Timepieces</ThemedText>
              <Pressable
                onPress={() => setSortModalVisible(false)}
                style={({ pressed }) => [styles.modalCloseChip, pressed && { opacity: 0.85 }]}
                accessibilityLabel="Close sort modal"
              >
                <X size={18} color={colors.textSecondary as ColorValue} />
              </Pressable>
            </View>
            <View style={styles.modalOptions}>
              {SORT_OPTIONS.map((option) => {
                const isSelected = sortOption === option;
                return (
                  <Pressable
                    key={option}
                    style={({ pressed }) => [
                      styles.modalOptionItem,
                      isSelected && styles.modalOptionItemActive,
                      pressed && { opacity: 0.95 },
                    ]}
                    onPress={() => {
                      setSortOption(option);
                      setSortModalVisible(false);
                    }}
                  >
                    <ThemedText
                      variant="headline"
                      style={[
                        styles.modalOptionText,
                        isSelected && styles.modalOptionTextActive,
                      ]}
                    >
                      {option}
                    </ThemedText>
                    {isSelected ? (
                      <View style={styles.modalCheckWrap}>
                        <Check size={18} color={'#FFFBF2' as ColorValue} />
                      </View>
                    ) : null}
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
  screen: { flex: 1, backgroundColor: colors.surfaceCanvas as ColorValue },
  listContent: { paddingBottom: 160 },
  headerRegion: { marginBottom: spacing.lg },

  greetingHero: {
    backgroundColor: accent.peachCream as ColorValue,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    padding: spacing.xl,
    marginBottom: spacing.xl,
    boxShadow: shadows.raised,
    overflow: 'hidden',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroEyebrow: { letterSpacing: 3, fontWeight: '900' },
  heroTitle: { marginTop: spacing.sm, letterSpacing: -1.4 },

  attentionBanner: {
    marginTop: spacing.lg,
    backgroundColor: accent.peachSoft as ColorValue,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    alignSelf: 'flex-start',
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    boxShadow: shadows.subtle,
  },
  attentionDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  attentionText: {
    fontWeight: '800',
    color: colors.textPrimary as ColorValue,
  },

  heroStats: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  heroStatCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    padding: spacing.md,
    boxShadow: shadows.subtle,
  },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfacePrimary as ColorValue,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    marginBottom: spacing.lg,
    borderCurve: 'continuous',
    boxShadow: shadows.soft,
  },
  searchIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: accent.peachCream as ColorValue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
    flexShrink: 0,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary as ColorValue,
    paddingVertical: 10,
    paddingHorizontal: 4,
    fontWeight: '600',
  },
  clearSearchButton: {
    padding: spacing.xs,
    marginHorizontal: spacing.xs,
  },

  filters: { gap: spacing.sm, paddingBottom: spacing.md, paddingRight: spacing.xs },
  pill: {
    backgroundColor: colors.surfacePrimary as ColorValue,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    boxShadow: shadows.subtle,
  },
  pillActive: {
    backgroundColor: accent.peach as ColorValue,
    boxShadow: shadows.soft,
  },
  pillText: { color: colors.textSecondary as ColorValue, fontWeight: '800' },
  pillTextActive: { color: '#FFFBF2' as ColorValue, fontWeight: '900', letterSpacing: 0.3 },
  newCollectionPill: {
    backgroundColor: accent.peachSoft as ColorValue,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    paddingRight: spacing.lg,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    boxShadow: shadows.subtle,
  },
  newPillIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: accent.peachCream as ColorValue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newCollectionPillText: { color: accent.peachInk as ColorValue, fontWeight: '900', letterSpacing: 0.2 },

  subCollectionCard: {
    backgroundColor: colors.surfacePrimary as ColorValue,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderCurve: 'continuous',
    boxShadow: shadows.soft,
  },
  subCollectionTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  subCollectionIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: accent.peachCream as ColorValue,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  subCollectionFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceSecondary as ColorValue,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sortTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfacePrimary as ColorValue,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    paddingRight: spacing.md,
    borderCurve: 'continuous',
    boxShadow: shadows.subtle,
  },
  sortIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: accent.peachCream as ColorValue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  sortTriggerText: { color: colors.textPrimary as ColorValue, fontWeight: '900', letterSpacing: 0.2 },

  column: { gap: spacing.md, marginBottom: spacing.md },

  noResults: {
    borderRadius: radius.xl,
    backgroundColor: colors.surfacePrimary as ColorValue,
    padding: spacing.xxxxl,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.lg,
    borderCurve: 'continuous',
    boxShadow: shadows.soft,
  },
  noResultsIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: accent.peachCream as ColorValue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    boxShadow: shadows.subtle,
  },
  noResultsText: { marginTop: spacing.sm, textAlign: 'center', maxWidth: 280 },

  floatingFabContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.xl,
    alignItems: 'center',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 11, 7, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surfacePrimary as ColorValue,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxxl,
    borderCurve: 'continuous',
    boxShadow: shadows.overlay,
  },
  modalGrabber: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surfaceTertiary as ColorValue,
    marginBottom: spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  modalCloseChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceSecondary as ColorValue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOptions: { gap: spacing.sm },
  modalOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary as ColorValue,
    borderCurve: 'continuous',
    minHeight: 58,
  },
  modalOptionItemActive: {
    backgroundColor: accent.peach as ColorValue,
    boxShadow: shadows.soft,
  },
  modalOptionText: { color: colors.textSecondary as ColorValue, fontWeight: '800' },
  modalOptionTextActive: { color: '#FFFBF2' as ColorValue, fontWeight: '900' },
  modalCheckWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
