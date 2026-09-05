import type { ElementType, ReactNode } from 'react';
import { StyleSheet, View, type ColorValue, Linking, Pressable } from 'react-native';
import { colors, accent, radius, spacing, shadows } from '../theme';
import { ThemedText } from './ThemedText';

export type SpecCardTone = 'default' | 'peach' | 'mint' | 'rose' | 'violet';

const TONES: Record<SpecCardTone, { bg: ColorValue; iconBg: ColorValue; iconTint: ColorValue; eyebrow: ColorValue }> = {
  default: {
    bg: colors.surfacePrimary as ColorValue,
    iconBg: colors.surfaceSecondary as ColorValue,
    iconTint: colors.textSecondary as ColorValue,
    eyebrow: colors.textTertiary as ColorValue,
  },
  peach: {
    bg: accent.peachCream as ColorValue,
    iconBg: accent.peachSoft as ColorValue,
    iconTint: accent.peach as ColorValue,
    eyebrow: accent.peachInk as ColorValue,
  },
  mint: {
    bg: '#E7FBEF',
    iconBg: '#C6F3D3',
    iconTint: accent.emerald as ColorValue,
    eyebrow: accent.emerald as ColorValue,
  },
  rose: {
    bg: '#FFE9ED',
    iconBg: '#FFCFD7',
    iconTint: accent.rose as ColorValue,
    eyebrow: accent.rose as ColorValue,
  },
  violet: {
    bg: '#F3EAFF',
    iconBg: '#E5D2FF',
    iconTint: '#8A2BE2',
    eyebrow: '#5B1FB0',
  },
};

export type SpecCardProps = {
  eyebrow?: string;
  icon?: ElementType;
  title: string;
  value?: ReactNode;
  selectable?: boolean;
  tone?: SpecCardTone;
  link?: string;
  onPress?: () => void;
  valueTextVariant?: 'body' | 'headline' | 'title2' | 'caption';
  emptyText?: string;
};

export function SpecCard({
  eyebrow,
  icon: IconProp,
  title,
  value,
  selectable = false,
  tone = 'default',
  link,
  onPress,
  valueTextVariant = 'headline',
  emptyText = '—',
}: SpecCardProps) {
  const t = TONES[tone];
  const hasAction = !!link || !!onPress;
  const onCardPress = () => {
    if (link) Linking.openURL(link).catch(() => undefined);
    else onPress?.();
  };

  const cardBase = [
    styles.card,
    { backgroundColor: t.bg },
  ];

  return (
    <Pressable
      disabled={!hasAction}
      onPress={onCardPress}
      style={({ pressed }) => [
        ...cardBase,
        hasAction ? { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] } : null,
      ]}
    >
      {eyebrow ? (
        <ThemedText variant="micro" style={{ color: t.eyebrow, textTransform: 'uppercase', marginBottom: spacing.sm, letterSpacing: 1.8 }}>
          {eyebrow}
        </ThemedText>
      ) : null}
      <View style={styles.row}>
        {IconProp ? (
          <View style={[styles.iconWrap, { backgroundColor: t.iconBg }]}>
            <IconProp size={18} color={t.iconTint as ColorValue} />
          </View>
        ) : null}
        <View style={styles.body}>
          <ThemedText variant="caption" color="tertiary" numberOfLines={1} style={{ fontWeight: '700' }}>
            {title}
          </ThemedText>
          {value !== undefined && value !== null && value !== '' ? (
            typeof value === 'string' || typeof value === 'number' ? (
              <ThemedText variant={valueTextVariant} selectable={selectable} style={{ fontWeight: '800' }}>
                {String(value)}
              </ThemedText>
            ) : (
              <View pointerEvents="box-none">{value}</View>
            )
          ) : (
            <ThemedText variant="body" color="tertiary" style={{ fontWeight: '700' }}>
              {emptyText}
            </ThemedText>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export function SectionCard({
  title,
  eyebrow,
  children,
  style,
}: {
  title?: string;
  eyebrow?: string;
  children: ReactNode;
  style?: any;
}) {
  return (
    <View style={[styles.section, style]}>
      {(eyebrow || title) ? (
        <View style={styles.sectionHead}>
          {eyebrow ? (
            <ThemedText variant="eyebrow" color="tertiary">
              {eyebrow}
            </ThemedText>
          ) : null}
          {title ? <ThemedText variant="title2">{title}</ThemedText> : null}
        </View>
      ) : null}
      <View style={styles.grid}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    padding: spacing.md,
    borderWidth: 0,
    boxShadow: shadows.soft,
    minHeight: 92,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  section: {
    marginTop: spacing.xxxl,
    gap: spacing.md,
  },
  sectionHead: {
    paddingHorizontal: 2,
    gap: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});

export default SpecCard;
