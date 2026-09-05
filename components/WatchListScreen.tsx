import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Archive, ChevronRight, Plus, ShieldCheck } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getOwnedWatches, getWishlistWatches, Watch } from '../lib/db';
import {
  colors,
  priority,
  accent,
  spacing,
  radius,
  shadows,
} from '../theme';

type Props = { status: Watch['status'] };

export default function WatchListScreen({ status }: Props) {
  const router = useRouter();
  const [watches, setWatches] = useState<Watch[]>([]);

  useFocusEffect(useCallback(() => {
    let active = true;
    (status === 'owned' ? getOwnedWatches() : getWishlistWatches())
      .then((items) => { if (active) setWatches(items); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [status]));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="automatic">
      <View style={styles.privacyNote}>
        <ShieldCheck size={18} color={accent.emerald} />
        <Text style={styles.privacyText}>Private by design. Your collection stays on this device.</Text>
      </View>

      <View style={styles.intro}>
        <View>
          <Text style={styles.eyebrow}>
            {status === 'owned' ? 'THE VAULT' : 'ON THE RADAR'}
          </Text>
          <Text style={styles.title}>
            {status === 'owned' ? 'Your collection.' : 'Pieces to find.'}
          </Text>
        </View>
        <Text style={styles.count}>
          {watches.length.toString().padStart(2, '0')}
        </Text>
      </View>

      {watches.length === 0 ? (
        <View style={styles.empty}>
          <Archive size={30} color={colors.tertiaryLabel} />
          <Text style={styles.emptyTitle}>Nothing here yet</Text>
          <Text style={styles.emptyText}>Start building this part of your watch story.</Text>
          <Pressable style={styles.addButton} onPress={() => router.push('/add-watch')}>
            <Plus size={17} color={colors.surfacePrimary} />
            <Text style={styles.addButtonText}>ADD WATCH</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.watchList}>
          {watches.map((watch) => (
            <Pressable
              key={watch.id}
              style={({ pressed }) => [styles.watchCard, pressed && styles.watchCardPressed]}
              onPress={() => router.push(`/watch/${watch.id}`)}
            >
              <View style={styles.watchImage}>
                <Archive size={26} color={colors.tertiaryLabel} />
                <Text style={styles.imageLabel}>NO PHOTO</Text>
              </View>
              <View style={styles.watchInfo}>
                <Text style={styles.brand}>{watch.brand.toUpperCase()}</Text>
                <View style={styles.titleRow}>
                  <Text style={styles.model} numberOfLines={2}>{watch.model_name}</Text>
                  {watch.priority === 'Grail' ? (
                    <View style={[styles.grailBadge, { backgroundColor: priority.grail.bg }]}>
                      <Text style={[styles.grailBadgeText, { color: priority.grail.text }]}>
                        GRAIL
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.ref}>
                  {watch.reference_number || 'Reference pending'} · {watch.movement_type || 'Movement pending'}
                </Text>
                <Text style={status === 'owned' ? styles.ownedTag : styles.wishlistTag}>
                  {status.toUpperCase()}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.tertiaryLabel} />
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surfaceCanvas,
  },
  content: {
    padding: spacing.xxl,
    paddingBottom: spacing.xxxxl,
  },
  privacyNote: {
    backgroundColor: accent.peachCream,
    borderWidth: 1,
    borderColor: accent.peachSoft,
    padding: spacing.md,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xxxl,
    borderCurve: 'continuous',
  },
  privacyText: {
    color: accent.peachInk,
    fontSize: 12,
    flex: 1,
    fontWeight: '500',
  },
  intro: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing.lg,
  },
  eyebrow: {
    color: colors.textTertiary,
    fontSize: 10,
    letterSpacing: 1.8,
    fontWeight: '800',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 27,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  count: {
    color: accent.peach,
    fontSize: 29,
    fontWeight: '800',
  },
  empty: {
    minHeight: 280,
    borderWidth: 1,
    borderColor: colors.divider,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    backgroundColor: colors.surfacePrimary,
    borderCurve: 'continuous',
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginTop: spacing.lg,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: accent.peach,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderCurve: 'continuous',
    boxShadow: shadows.soft,
  },
  addButtonText: {
    color: colors.surfacePrimary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  watchList: {
    gap: spacing.md,
  },
  watchCard: {
    backgroundColor: colors.surfacePrimary,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderCurve: 'continuous',
    boxShadow: shadows.subtle,
  },
  watchCardPressed: {
    backgroundColor: colors.surfaceSecondary,
    opacity: 0.95,
  },
  watchImage: {
    width: 76,
    height: 86,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderCurve: 'continuous',
  },
  imageLabel: {
    color: colors.textTertiary,
    fontSize: 8,
    letterSpacing: 0.8,
    fontWeight: '700',
  },
  watchInfo: {
    flex: 1,
  },
  brand: {
    color: accent.peach,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  model: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    flexShrink: 1,
  },
  grailBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  grailBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  ref: {
    color: colors.textTertiary,
    fontSize: 11,
    marginTop: 5,
  },
  ownedTag: {
    color: accent.emerald,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 9,
  },
  wishlistTag: {
    color: accent.peach,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 9,
  },
});
