import { useMemo, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image as ExpoImage } from 'expo-image';
import {
  Archive,
  ArrowLeft,
  Battery,
  Check,
  Clock,
  Compass,
  DollarSign,
  Droplets,
  Folder,
  Gauge,
  Images,
  MoreVertical,
  Palette,
  Pencil,
  Ruler,
  ShieldCheck,
  Shirt,
  Wrench,
} from 'lucide-react-native';
import { useWatchContext } from '../../context/WatchContext';
import { Watch } from '../../lib/db';
import { colors, battery } from '../../theme/colors';

const dayMs = 24 * 60 * 60 * 1000;

function formatLastWorn(dateString?: string | null): string {
  if (!dateString) return 'Never logged';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Never logged';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const targetTime = date.getTime();

  if (targetTime >= startOfToday) {
    return 'Today';
  } else if (targetTime >= startOfYesterday) {
    return 'Yesterday';
  } else {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  }
}

function calculateBatteryHealth(watch: Watch) {
  const lastChange = watch.last_battery_change || (watch as any).lastBatteryChange;
  const estYears = watch.estimated_battery_years ?? (watch as any).estimatedBatteryYears ?? 3;
  if (!lastChange) return { percentage: 0, hasData: false, monthsLeft: null };

  const start = new Date(lastChange).getTime();
  if (Number.isNaN(start)) return { percentage: 0, hasData: false, monthsLeft: null };

  const totalMs = estYears * 365.25 * dayMs;
  const elapsedMs = Date.now() - start;
  const remainingMs = totalMs - elapsedMs;

  const percentage = Math.max(0, Math.min(100, Math.round((remainingMs / totalMs) * 100)));
  const monthsLeft = Math.floor(remainingMs / (30.4375 * dayMs));

  return { percentage, hasData: true, monthsLeft };
}

function SpecCard({
  icon: Icon,
  label,
  value,
  subtext,
  cardWidth,
}: {
  icon: any;
  label: string;
  value: string;
  subtext?: string;
  cardWidth: number;
}) {
  return (
    <View style={[styles.specCard, { width: cardWidth }]}>
      <View style={styles.specIconWrap}>
        <Icon size={16} color={colors.secondaryLabel} />
      </View>
      <View style={styles.specBody}>
        <Text numberOfLines={1} style={styles.specLabel}>
          {label}
        </Text>
        <Text numberOfLines={1} style={styles.specValue} selectable>
          {value}
        </Text>
        {subtext ? (
          <Text numberOfLines={1} style={styles.specSub}>
            {subtext}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export default function WatchDetailRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const horizontalPadding = Math.max(16, Math.min(28, width * 0.055));
  const topButtonInset = 16;

  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    ownedWatches,
    wishlistWatches,
    collections,
    logWearToday,
    deleteWatch,
    logBatteryReplacement,
    logService,
  } = useWatchContext();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const flatListRef = useRef<FlatList<string>>(null);
  const [justWorn, setJustWorn] = useState(false);
  const [batteryActionSuccess, setBatteryActionSuccess] = useState(false);
  const [serviceActionSuccess, setServiceActionSuccess] = useState(false);

  const watch = useMemo(() => {
    return [...ownedWatches, ...wishlistWatches].find((w) => w.id === id) ?? null;
  }, [ownedWatches, wishlistWatches, id]);

  const collection = useMemo(() => {
    if (!watch?.collection_id) return null;
    return collections.find((c) => c.id === watch.collection_id) ?? null;
  }, [collections, watch?.collection_id]);

const images: string[] = useMemo(() => {
  if (!watch) return [];

  let parsed: string[] = [];

  if (Array.isArray(watch.images)) {
    parsed = watch.images;
  } else if (typeof watch.images === 'string') {
    const raw: string = watch.images;
    try {
      const result = JSON.parse(raw);
      if (Array.isArray(result)) {
        parsed = result.map(String);
      } else if (typeof result === 'string') {
        parsed = result.split(',').map((s) => s.trim());
      }
    } catch {
      parsed = raw.split(',').map((s) => s.trim());
    }
  }

  const list: string[] = parsed.filter(Boolean);

if (list.length === 0 && watch.image_uri) {
  list.push(watch.image_uri);
}

return list;
}, [watch]);

  const movementType = (watch?.movement_type || '').toLowerCase();
  const isQuartzOrSolar = movementType === 'quartz' || movementType === 'solar';
  const isMechanical = movementType === 'automatic' || movementType === 'manual';

  const batteryHealth = useMemo(() => {
    return watch ? calculateBatteryHealth(watch) : { percentage: 0, hasData: false, monthsLeft: null };
  }, [watch]);

  const heroHeight = Math.min(height * 0.44, Math.max(300, width * 0.95));
  const cardWidth = (width - horizontalPadding * 2 - 12) / 2;

  const handleLogWearToday = async () => {
    if (!watch) return;
    setJustWorn(true);
    try {
      try {
        const Haptics = require('expo-haptics');
        Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle?.Light);
      } catch {}
      await logWearToday(watch.id);
    } catch (err) {
      console.error('Failed to log wear today:', err);
    }
    setTimeout(() => setJustWorn(false), 2200);
  };

  const handleBatteryReplacement = async () => {
    if (!watch) return;
    try {
      await logBatteryReplacement(watch.id);
      setBatteryActionSuccess(true);
      setTimeout(() => setBatteryActionSuccess(false), 2500);
    } catch {
      Alert.alert('Error', 'Could not log battery replacement.');
    }
  };

  const handleLogService = async () => {
    if (!watch) return;
    try {
      await logService(watch.id);
      setServiceActionSuccess(true);
      setTimeout(() => setServiceActionSuccess(false), 2500);
    } catch {
      Alert.alert('Error', 'Could not log service.');
    }
  };

  const confirmDelete = () => {
    if (!watch) return;
    Alert.alert(
      'Delete Timepiece',
      `Are you sure you want to remove ${watch.brand} ${watch.model_name} from your vault? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteWatch(watch.id);
            router.back();
          },
        },
      ]
    );
  };

  const openActionMenu = () => {
    if (!watch) return;
    Alert.alert(
      `${watch.brand} ${watch.model_name}`,
      'Choose an action for this timepiece:',
      [
        {
          text: 'Edit Timepiece',
          onPress: () => router.push(`/add-watch?id=${watch.id}`),
        },
        {
          text: 'Delete Watch',
          style: 'destructive',
          onPress: confirmDelete,
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  if (!watch) {
    return (
      <View
        style={[
          styles.screen,
          styles.notFoundContainer,
          { paddingTop: 16, paddingHorizontal: horizontalPadding },
        ]}
      >
        <Pressable
          accessibilityLabel="Go back"
          style={styles.circleButtonFallback}
          onPress={() => router.back()}
        >
          <ArrowLeft size={20} color={colors.label} />
        </Pressable>
        <View style={styles.notFoundCard}>
          <View style={styles.notFoundIconCircle}>
            <Archive size={36} color={colors.tertiaryLabel} />
          </View>
          <Text style={styles.notFoundTitle} selectable>Timepiece Not Found</Text>
          <Text style={styles.notFoundDesc}>
            This watch may have been deleted or does not exist in your vault.
          </Text>
          <Pressable style={styles.returnButton} onPress={() => router.push('/(tabs)')}>
            <Text style={styles.returnButtonText}>RETURN TO VAULT</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  let progressFillColor = battery.goodText;
  let progressTrackColor = battery.goodBg;
  let batteryStatusLabel = 'Optimal Charge';

  if (batteryHealth.percentage < 20) {
    progressFillColor = battery.dangerText;
    progressTrackColor = battery.dangerBg;
    batteryStatusLabel = 'Needs Replacement Soon';
  } else if (batteryHealth.percentage <= 50) {
    progressFillColor = battery.warningText;
    progressTrackColor = battery.warningBg;
    batteryStatusLabel = 'Medium Capacity';
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: Math.max(36, insets.bottom + 24) }]}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={[styles.hero, { height: heroHeight }]}>
        {images.length > 1 ? (
          <>
            <FlatList
              ref={flatListRef}
              data={images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              bounces={false}
              keyExtractor={(item, idx) => `${item}-${idx}`}
              getItemLayout={(_, index) => ({
                length: width,
                offset: width * index,
                index,
              })}
              onMomentumScrollEnd={(e) => {
                const offset = e.nativeEvent.contentOffset.x;
                const index = Math.round(offset / width);
                setActiveImageIndex(Math.max(0, Math.min(index, images.length - 1)));
              }}
              renderItem={({ item }) => (
                <ExpoImage
                  source={{ uri: item }}
                  style={{ width, height: heroHeight }}
                  contentFit="cover"
                  transition={300}
                  placeholder={{ blurhash: 'L5H2EC=PM+yV0g-mq.wG9c010J}I' }}
                />
              )}
            />

            <View style={styles.paginationDots}>
              {images.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.paginationDot,
                    idx === activeImageIndex && styles.paginationDotActive,
                  ]}
                />
              ))}
            </View>

            <View style={styles.photoCountBadge}>
              <Images size={11} color={colors.systemBackground} />
              <Text style={styles.photoCountText}>
                {activeImageIndex + 1} / {images.length}
              </Text>
            </View>
          </>
        ) : images.length === 1 ? (
          <ExpoImage
            source={{ uri: images[0] }}
            style={styles.heroImage}
            contentFit="cover"
            transition={300}
            placeholder={{ blurhash: 'L5H2EC=PM+yV0g-mq.wG9c010J}I' }}
          />
        ) : (
          <View style={styles.heroPlaceholder}>
            <Shirt size={52} color={colors.tertiaryLabel} />
            <Text numberOfLines={1} style={styles.heroPlaceholderText}>
              NO PHOTO AVAILABLE
            </Text>
          </View>
        )}

        <Pressable
          accessibilityLabel="Go back"
          style={[styles.circleButton, { top: topButtonInset, left: horizontalPadding }]}
          onPress={() => router.back()}
        >
          <ArrowLeft size={20} color={colors.label} />
        </Pressable>
        <Pressable
          accessibilityLabel="Watch actions menu"
          style={[styles.circleButton, { top: topButtonInset, right: horizontalPadding }]}
          onPress={openActionMenu}
        >
          <MoreVertical size={20} color={colors.label} />
        </Pressable>
      </View>

      <View style={[styles.titleBlock, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.tagsRow}>
          {collection && (
            <Pressable
              accessibilityLabel={`View ${collection.name} collection`}
              style={styles.collectionBadge}
              onPress={() => {
                router.push({
                  pathname: '/(tabs)',
                  params: { category: collection.name },
                });
              }}
            >
              <Folder size={12} color={colors.label} />
              <Text numberOfLines={1} style={styles.collectionBadgeText} selectable>
                {collection.name}
              </Text>
            </Pressable>
          )}

          {watch.colorway && (
            <View style={styles.colorwayBadge}>
              <Palette size={12} color={battery.warningText} />
              <Text numberOfLines={1} style={styles.colorwayBadgeText} selectable>
                {watch.colorway}
              </Text>
            </View>
          )}
        </View>

        <Text numberOfLines={1} style={styles.brand} selectable>
          {watch.brand.toUpperCase()}
        </Text>
        <Text
          numberOfLines={2}
          style={[
            styles.model,
            {
              fontSize: Math.min(30, Math.max(22, width * 0.07)),
              lineHeight: Math.min(36, Math.max(28, width * 0.085)),
            },
          ]}
          selectable
        >
          {watch.model_name}
        </Text>
        {watch.nickname ? (
          <Text numberOfLines={1} style={styles.nickname} selectable>
            {watch.nickname}
          </Text>
        ) : null}
        {watch.reference_number ? (
          <Text numberOfLines={1} style={styles.reference} selectable>
            Ref. {watch.reference_number}
          </Text>
        ) : null}

        <View style={styles.wearActionContainer}>
          <Pressable
            accessibilityLabel="Log wear today"
            style={[styles.primaryWearButton, justWorn && styles.primaryWearButtonSuccess]}
            onPress={handleLogWearToday}
          >
            {justWorn ? (
              <>
                <Check size={17} color={colors.systemBackground} strokeWidth={2.8} />
                <Text style={styles.primaryWearButtonText}>WORN TODAY!</Text>
              </>
            ) : (
              <>
                <Shirt size={17} color={colors.systemBackground} />
                <Text style={styles.primaryWearButtonText}>LOG WEAR TODAY</Text>
              </>
            )}
          </Pressable>

          <View style={styles.wearMetaRow}>
            <View style={styles.wornCountBadge}>
              <Shirt size={12} color={colors.secondaryLabel} />
              <Text style={styles.wornCountText}>
                {justWorn
                  ? `Worn ${(watch.worn_count || 0) + 1} Times`
                  : `Worn ${watch.worn_count || 0} ${(watch.worn_count || 0) === 1 ? 'Time' : 'Times'}`}
              </Text>
            </View>
            <View style={styles.lastWornBadge}>
              <Clock size={12} color={colors.secondaryLabel} />
              <Text style={styles.lastWornText}>
                Last worn: {justWorn ? 'Today' : formatLastWorn(watch.last_worn)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={[styles.sectionHeadingRow, { paddingHorizontal: horizontalPadding }]}>
        <Text style={styles.sectionHeading}>TECHNICAL SPECIFICATIONS</Text>
      </View>
      <View style={[styles.specGrid, { paddingHorizontal: horizontalPadding }]}>
        <SpecCard
          icon={Gauge}
          label="MOVEMENT & CALIBER"
          value={watch.movement_type || 'Automatic'}
          subtext={watch.caliber ? `Caliber ${watch.caliber}` : 'Caliber details pending'}
          cardWidth={cardWidth}
        />
        <SpecCard
          icon={Compass}
          label="CASE & LUG-TO-LUG"
          value={watch.case_diameter || 'Not specified'}
          subtext={watch.lug_to_lug ? `${watch.lug_to_lug} L2L` : 'Lug-to-lug pending'}
          cardWidth={cardWidth}
        />
        <SpecCard
          icon={Ruler}
          label="LUG WIDTH (STRAP)"
          value={watch.lug_width || 'Not specified'}
          subtext="Standard fitting"
          cardWidth={cardWidth}
        />
        <SpecCard
          icon={Droplets}
          label="WATER RESISTANCE"
          value={watch.water_resistance || 'Not specified'}
          subtext="Depth rating"
          cardWidth={cardWidth}
        />
      </View>

      <View style={[styles.sectionHeadingRow, { paddingHorizontal: horizontalPadding, marginTop: 22 }]}>
        <Text style={styles.sectionHeading}>
          {watch.status === 'owned' ? 'PURCHASE & ACQUISITION' : 'WISHLIST TARGET'}
        </Text>
      </View>
      <View style={[styles.specGrid, { paddingHorizontal: horizontalPadding }]}>
        <SpecCard
          icon={DollarSign}
          label={watch.status === 'owned' ? 'PURCHASE PRICE' : 'TARGET PRICE'}
          value={
            watch.status === 'owned'
              ? watch.purchase_price !== null && watch.purchase_price !== undefined
                ? `$${watch.purchase_price.toLocaleString()}`
                : 'Not recorded'
              : watch.target_price !== null && watch.target_price !== undefined
                ? `$${watch.target_price.toLocaleString()}`
                : 'Not set'
          }
          subtext={watch.status === 'owned' ? 'Acquisition cost' : 'Budget threshold'}
          cardWidth={cardWidth}
        />
        <SpecCard
          icon={Clock}
          label={watch.status === 'owned' ? 'PURCHASE DATE' : 'PRIORITY'}
          value={
            watch.status === 'owned'
              ? watch.purchase_date || 'Not recorded'
              : watch.priority || 'Medium'
          }
          subtext={watch.status === 'owned' ? 'Date of acquisition' : 'Acquisition priority'}
          cardWidth={cardWidth}
        />
        {watch.seller ? (
          <SpecCard
            icon={Folder}
            label="SELLER / RETAILER"
            value={watch.seller}
            subtext="Purchase source"
            cardWidth={cardWidth}
          />
        ) : null}
        {watch.status === 'owned' && watch.purchase_date ? null : watch.status !== 'owned' && watch.wishlist_url ? (
          <SpecCard
            icon={ShieldCheck}
            label="LISTING URL"
            value="Saved link"
            subtext="Tap to open (if configured)"
            cardWidth={cardWidth}
          />
        ) : null}
      </View>

      <View style={[styles.sectionHeadingRow, { paddingHorizontal: horizontalPadding, marginTop: 22 }]}>
        <Text style={styles.sectionHeading}>
          {isQuartzOrSolar ? 'BATTERY HEALTH & LIFECYCLE' : 'SERVICE & POWER RESERVE'}
        </Text>
      </View>

      {isQuartzOrSolar ? (
        <View style={[styles.healthModuleCard, { marginHorizontal: horizontalPadding }]}>
          <View style={styles.healthModuleHeader}>
            <View style={styles.healthHeaderCopy}>
              <Text style={styles.healthModuleEyebrow}>
                {watch.battery_type ? `${watch.battery_type} BATTERY` : 'QUARTZ / SOLAR POWER'}
              </Text>
              <Text style={styles.healthModuleTitle} selectable>
                {batteryHealth.hasData ? `${batteryHealth.percentage}% Battery Life` : 'Installation Date Needed'}
              </Text>
              <Text style={styles.healthStatusSub}>{batteryStatusLabel}</Text>
            </View>
            <View style={[styles.healthIconCircle, { backgroundColor: progressTrackColor }]}>
              <Battery size={22} color={progressFillColor} />
            </View>
          </View>

          <View style={[styles.progressTrack, { backgroundColor: progressTrackColor }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${batteryHealth.hasData ? batteryHealth.percentage : 100}%`,
                  backgroundColor: progressFillColor,
                },
              ]}
            />
          </View>

          <View style={styles.healthMetaRow}>
            <Text style={styles.healthMetaText}>
              {batteryHealth.monthsLeft !== null
                ? `${Math.max(0, batteryHealth.monthsLeft)} months remaining`
                : 'Estimated ~3.0 yrs'}
            </Text>
            <Text style={styles.healthMetaText}>
              {watch.last_battery_change
                ? `Last changed: ${watch.last_battery_change}`
                : 'No battery log recorded'}
            </Text>
          </View>

          <Pressable
            accessibilityLabel="Log battery replacement"
            style={[styles.secondaryActionButton, batteryActionSuccess && styles.secondaryActionSuccess]}
            onPress={handleBatteryReplacement}
          >
            {batteryActionSuccess ? (
              <>
                <Check size={15} color={battery.goodText} />
                <Text style={styles.secondaryActionSuccessText}>NEW BATTERY RECORDED!</Text>
              </>
            ) : (
              <>
                <Pencil size={15} color={colors.label} />
                <Text style={styles.secondaryActionButtonText}>LOG BATTERY REPLACEMENT</Text>
              </>
            )}
          </Pressable>
        </View>
      ) : (
        <View style={[styles.healthModuleCard, { marginHorizontal: horizontalPadding }]}>
          <View style={styles.healthModuleHeader}>
            <View style={styles.healthHeaderCopy}>
              <Text style={styles.healthModuleEyebrow}>MECHANICAL ESCAPEMENT</Text>
              <Text style={styles.healthModuleTitle} selectable>
                {watch.power_reserve ? watch.power_reserve : 'approx. 40 - 70 Hours Reserve'}
              </Text>
              <Text style={styles.healthStatusSub}>
                {watch.last_service_date
                  ? `Last serviced on ${watch.last_service_date}`
                  : 'No service history logged yet'}
              </Text>
            </View>
            <View style={[styles.healthIconCircle, { backgroundColor: colors.secondarySystemFill }]}>
              <ShieldCheck size={22} color={colors.label} />
            </View>
          </View>

          <Pressable
            accessibilityLabel="Log service"
            style={[styles.secondaryActionButton, serviceActionSuccess && styles.secondaryActionSuccess]}
            onPress={handleLogService}
          >
            {serviceActionSuccess ? (
              <>
                <Check size={15} color={battery.goodText} />
                <Text style={styles.secondaryActionSuccessText}>SERVICE RECORDED FOR TODAY!</Text>
              </>
            ) : (
              <>
                <Wrench size={15} color={colors.label} />
                <Text style={styles.secondaryActionButtonText}>LOG SERVICE</Text>
              </>
            )}
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.groupedBackground,
  },
  content: {
    paddingBottom: 40,
  },
  notFoundContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  notFoundCard: {
    backgroundColor: colors.systemBackground,
    borderRadius: 24,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.separator,
    padding: 32,
    alignItems: 'center',
    maxWidth: 340,
    width: '100%',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
  },
  notFoundIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderCurve: 'continuous',
    backgroundColor: colors.secondarySystemFill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  notFoundTitle: {
    color: colors.label,
    fontSize: 20,
    fontWeight: '800',
  },
  notFoundDesc: {
    color: colors.secondaryLabel,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },
  returnButton: {
    backgroundColor: colors.label,
    borderRadius: 999,
    borderCurve: 'continuous',
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 20,
  },
  returnButtonText: {
    color: colors.systemBackground,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  hero: {
    width: '100%',
    backgroundColor: colors.separator,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    borderCurve: 'continuous',
    overflow: 'hidden',
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  heroPlaceholderText: {
    color: colors.tertiaryLabel,
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
  paginationDots: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  paginationDotActive: {
    width: 18,
    backgroundColor: colors.systemBackground,
  },
  photoCountBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderRadius: 999,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 5,
    zIndex: 5,
  },
  photoCountText: {
    color: colors.systemBackground,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  circleButton: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: colors.systemFill,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
    zIndex: 10,
  },
  circleButtonFallback: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderCurve: 'continuous',
    backgroundColor: colors.systemBackground,
    borderWidth: 1,
    borderColor: colors.separator,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  titleBlock: {
    paddingTop: 20,
    paddingBottom: 14,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  collectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.systemBackground,
    borderWidth: 1,
    borderColor: colors.systemFill,
    borderRadius: 999,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  collectionBadgeText: {
    color: colors.label,
    fontSize: 10,
    fontWeight: '700',
  },
  colorwayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: battery.warningBg,
    borderWidth: 1,
    borderColor: battery.warningBorder,
    borderRadius: 999,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  colorwayBadgeText: {
    color: battery.warningText,
    fontSize: 10,
    fontWeight: '800',
  },
  brand: {
    color: colors.secondaryLabel,
    fontSize: 11,
    letterSpacing: 1.6,
    fontWeight: '800',
    marginTop: 4,
  },
  model: {
    color: colors.label,
    fontWeight: '800',
    marginTop: 4,
  },
  nickname: {
    color: colors.systemBlue,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
    fontStyle: 'italic',
  },
  reference: {
    color: colors.tertiaryLabel,
    fontSize: 12,
    marginTop: 4,
  },
  wearActionContainer: {
    marginTop: 18,
    gap: 10,
  },
  primaryWearButton: {
    backgroundColor: colors.label,
    borderRadius: 999,
    borderCurve: 'continuous',
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    boxShadow: '0 2px 5px rgba(0, 0, 0, 0.12)',
  },
  primaryWearButtonSuccess: {
    backgroundColor: colors.systemGreen,
  },
  primaryWearButtonText: {
    color: colors.systemBackground,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  wearMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  wornCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  wornCountText: {
    color: colors.secondaryLabel,
    fontSize: 11,
    fontWeight: '700',
  },
  lastWornBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  lastWornText: {
    color: colors.secondaryLabel,
    fontSize: 11,
    fontWeight: '600',
  },
  sectionHeadingRow: {
    marginBottom: 10,
  },
  sectionHeading: {
    color: colors.secondaryLabel,
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: '800',
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  specCard: {
    backgroundColor: colors.systemBackground,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.separator,
    padding: 14,
    minHeight: 88,
    justifyContent: 'space-between',
  },
  specIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderCurve: 'continuous',
    backgroundColor: colors.secondarySystemFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  specBody: {
    marginTop: 8,
  },
  specLabel: {
    color: colors.tertiaryLabel,
    fontSize: 8.5,
    letterSpacing: 0.8,
    fontWeight: '800',
  },
  specValue: {
    color: colors.label,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 3,
  },
  specSub: {
    color: colors.secondaryLabel,
    fontSize: 10,
    marginTop: 2,
  },
  healthModuleCard: {
    backgroundColor: colors.systemBackground,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: 18,
    boxShadow: '0 1px 6px rgba(0, 0, 0, 0.05)',
  },
  healthModuleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  healthHeaderCopy: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
  },
  healthModuleEyebrow: {
    color: colors.secondaryLabel,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: '800',
  },
  healthModuleTitle: {
    color: colors.label,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 3,
  },
  healthStatusSub: {
    color: colors.secondaryLabel,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  healthIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    borderCurve: 'continuous',
    overflow: 'hidden',
    marginTop: 18,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    borderCurve: 'continuous',
  },
  healthMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  healthMetaText: {
    color: colors.secondaryLabel,
    fontSize: 10.5,
    fontWeight: '600',
  },
  secondaryActionButton: {
    backgroundColor: colors.secondarySystemBackground,
    borderWidth: 1,
    borderColor: colors.systemFill,
    borderRadius: 999,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    marginTop: 18,
  },
  secondaryActionSuccess: {
    backgroundColor: battery.goodBg,
    borderColor: battery.goodBorder,
  },
  secondaryActionButtonText: {
    color: colors.label,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  secondaryActionSuccessText: {
    color: battery.goodText,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
