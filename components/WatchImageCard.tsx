import type { ElementType } from 'react';
import { Archive, Battery, Check, Palette, Shirt } from 'lucide-react-native';
import { Image as ExpoImage } from 'expo-image';
import {
  Pressable,
  StyleSheet,
  View,
  type ColorValue,
} from 'react-native';
import { Watch } from '../lib/db';
import {
  accent,
  battery as batteryColors,
  colors,
  radius,
  shadows,
  spacing,
} from '../theme';
import { ThemedText } from './ThemedText';
import { Button } from './Button';

const blurhash =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

const dayMs = 24 * 60 * 60 * 1000;

export function batteryMonthsLeft(watch: Watch): number | null {
  const lastChange = watch.last_battery_change || (watch as any).lastBatteryChange;
  const estYears = watch.estimated_battery_years ?? (watch as any).estimatedBatteryYears ?? 3;
  if (!lastChange) return null;
  const changedAt = new Date(lastChange).getTime();
  if (Number.isNaN(changedAt)) return null;
  const expiration = changedAt + estYears * 365.25 * dayMs;
  return Math.floor((expiration - Date.now()) / (30.4375 * dayMs));
}

export function batteryBadgeTone(monthsLeft: number | null): {
  bg: ColorValue;
  border: ColorValue;
  text: ColorValue;
  label: string;
  dot: ColorValue;
} {
  if (monthsLeft === null)
    return {
      bg: batteryColors.goodBg as ColorValue,
      border: batteryColors.goodBorder as ColorValue,
      text: batteryColors.goodText as ColorValue,
      label: 'BATTERY',
      dot: accent.emerald as ColorValue,
    };
  if (monthsLeft > 6)
    return {
      bg: batteryColors.goodBg as ColorValue,
      border: batteryColors.goodBorder as ColorValue,
      text: batteryColors.goodText as ColorValue,
      label: `${monthsLeft} MO LEFT`,
      dot: accent.emerald as ColorValue,
    };
  if (monthsLeft > 2)
    return {
      bg: batteryColors.warningBg as ColorValue,
      border: batteryColors.warningBorder as ColorValue,
      text: batteryColors.warningText as ColorValue,
      label: `${monthsLeft} MO LEFT`,
      dot: accent.peach as ColorValue,
    };
  return {
    bg: batteryColors.dangerBg as ColorValue,
    border: batteryColors.dangerBorder as ColorValue,
    text: batteryColors.dangerText as ColorValue,
    label: monthsLeft <= 0 ? 'REPLACE BATTERY' : `${monthsLeft} MO LEFT`,
    dot: accent.rose as ColorValue,
  };
}

export type WatchImageCardProps = {
  watch: Watch;
  onPress?: () => void;
  onWearToday?: (id: string) => void;
  isJustWorn?: boolean;
  cardStyle?: any;
  showWearButton?: boolean;
  brandColor?: ColorValue;
};

export function WatchImageCard({
  watch,
  onPress,
  onWearToday,
  isJustWorn = false,
  cardStyle,
  showWearButton = true,
  brandColor,
}: WatchImageCardProps) {
  const monthsLeft = batteryMonthsLeft(watch);
  const movement = (watch.movement_type || (watch as any).movementType || '').toLowerCase();
  const isMechanical = movement === 'automatic' || movement === 'manual';
  const showBattery = !isMechanical;
  const bat = batteryBadgeTone(monthsLeft);
  const wearCount = watch.worn_count ?? (watch as any).wearCount ?? 0;

  return (
    <Pressable
      accessibilityLabel={`Open ${watch.brand} ${watch.model_name}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
        cardStyle,
      ]}
    >
      <View style={styles.imageWrap}>
        {watch.image_uri ? (
          <ExpoImage
            source={{ uri: watch.image_uri }}
            style={styles.image}
            contentFit="cover"
            placeholder={blurhash}
            transition={250}
          />
        ) : (
          <View style={styles.placeholder}>
            <Archive size={34} color={colors.tertiaryLabel as ColorValue} />
            <ThemedText variant="micro" style={styles.placeholderText}>
              NO PHOTO YET
            </ThemedText>
          </View>
        )}

        {watch.colorway ? (
          <View style={styles.colorwayBadge}>
            <View style={[styles.badgeDot, { backgroundColor: accent.peach as ColorValue }]} />
            <ThemedText
              variant="micro"
              numberOfLines={1}
              style={[styles.colorwayBadgeText, { color: accent.peachInk as ColorValue }]}
            >
              {watch.colorway}
            </ThemedText>
          </View>
        ) : null}

        {showBattery ? (
          <View style={[styles.batteryBadge, { backgroundColor: bat.bg, borderColor: bat.border }]}>
            <Battery size={13} color={bat.text} />
            <ThemedText
              variant="micro"
              numberOfLines={1}
              style={[styles.batteryBadgeText, { color: bat.text }]}
            >
              {bat.label}
            </ThemedText>
          </View>
        ) : null}
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.cardCopy}>
          <View style={styles.brandRow}>
            <View style={[styles.brandDot, { backgroundColor: (brandColor ?? accent.peach) as ColorValue }]} />
            <ThemedText
              variant="micro"
              numberOfLines={1}
              style={[styles.brand, { color: (brandColor ?? accent.peach) as ColorValue }]}
            >
              {watch.brand.toUpperCase()}
            </ThemedText>
          </View>
          <ThemedText variant="title2" numberOfLines={2} style={styles.model} selectable>
            {watch.model_name}
          </ThemedText>
          <ThemedText variant="body" numberOfLines={1} style={styles.reference} selectable color="secondary">
            {watch.reference_number || 'Reference pending'}
          </ThemedText>

          <View style={styles.metaRow}>
            {watch.colorway ? (
              <View style={styles.colorwayPill}>
                <ThemedText variant="micro" style={[styles.colorwayPillText, { color: accent.peachInk as ColorValue }]}>
                  {watch.colorway}
                </ThemedText>
              </View>
            ) : null}

            <View style={[
              styles.wearCountPill,
              isJustWorn && styles.wearCountPillActive,
            ]}>
              <ThemedText
                variant="micro"
                numberOfLines={1}
                style={[styles.wearCountText, isJustWorn && styles.wearCountTextActive]}
              >
                {isJustWorn
                  ? '✓ WORN TODAY'
                  : wearCount === 0
                    ? 'NOT WORN YET'
                    : `WORN ${wearCount}×`}
              </ThemedText>
            </View>
          </View>
        </View>

        {showWearButton && onWearToday ? (
          <View style={styles.wearCTA}>
            <Button
              variant={isJustWorn ? 'success' : 'primary'}
              size="sm"
              accessibilityLabel={`Wear ${watch.brand} ${watch.model_name} today`}
              icon={(isJustWorn ? Check : Shirt) as ElementType}
              onPress={() => onWearToday(watch.id)}
              title={isJustWorn ? 'WORN' : 'WEAR'}
            />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surfacePrimary as ColorValue,
    borderWidth: 0,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderCurve: 'continuous',
    boxShadow: shadows.soft,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
    boxShadow: shadows.subtle,
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.surfaceTertiary as ColorValue,
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  placeholderText: {
    textTransform: 'uppercase',
    color: colors.textTertiary as ColorValue,
    letterSpacing: 1.4,
  },
  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
    flexShrink: 0,
  },
  colorwayBadge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: accent.peachSoft as ColorValue,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '72%',
    borderCurve: 'continuous',
    boxShadow: shadows.subtle,
  },
  colorwayBadgeText: { letterSpacing: 0.4, textTransform: 'none', fontWeight: '900' },
  batteryBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '78%',
    borderCurve: 'continuous',
    boxShadow: shadows.subtle,
  },
  batteryBadgeText: { fontWeight: '900', letterSpacing: 0.4 },
  cardFooter: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardCopy: { minWidth: 0, gap: 6 },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brand: { letterSpacing: 2.0, fontWeight: '900' },
  model: { marginTop: 2, fontWeight: '900' },
  reference: { marginTop: 2, fontWeight: '600' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  colorwayPill: {
    alignSelf: 'flex-start',
    backgroundColor: accent.peachCream as ColorValue,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderCurve: 'continuous',
  },
  colorwayPillText: { fontWeight: '900' },
  wearCountPill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surfaceSecondary as ColorValue,
    borderCurve: 'continuous',
  },
  wearCountPillActive: {
    backgroundColor: '#E7FBEF' as ColorValue,
  },
  wearCountText: { fontWeight: '900', letterSpacing: 0.6 },
  wearCountTextActive: {
    color: accent.emerald as ColorValue,
  },
  wearCTA: {
    marginTop: spacing.xs,
  },
});

export default WatchImageCard;
