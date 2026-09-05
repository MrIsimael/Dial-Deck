import { type ElementType } from 'react';
import { Pressable, StyleSheet, View, type ColorValue } from 'react-native';
import { colors, accent, radius, spacing, priority, battery, shadows } from '../theme';
import { ThemedText } from './ThemedText';

export type StatCapsuleTone =
  | 'default'
  | 'peach'
  | 'mint'
  | 'violet'
  | 'rose'
  | 'amber';

const TONES: Record<StatCapsuleTone, { bg: ColorValue; border: ColorValue; eyebrow: ColorValue; iconColor: ColorValue; iconBg: ColorValue }> = {
  default: {
    bg: colors.surfacePrimary as ColorValue,
    border: colors.divider as ColorValue,
    eyebrow: colors.textTertiary as ColorValue,
    iconColor: colors.textSecondary as ColorValue,
    iconBg: colors.surfaceSecondary as ColorValue,
  },
  peach: {
    bg: accent.peachCream as ColorValue,
    border: accent.peachSoft as ColorValue,
    eyebrow: accent.peachInk as ColorValue,
    iconColor: accent.peach as ColorValue,
    iconBg: '#FFE2C7' as ColorValue,
  },
  mint: {
    bg: battery.goodBg as ColorValue,
    border: battery.goodBg as ColorValue,
    eyebrow: battery.goodText as ColorValue,
    iconColor: battery.goodText as ColorValue,
    iconBg: '#C6F3D3' as ColorValue,
  },
  violet: {
    bg: priority.grail.bg as ColorValue,
    border: priority.grail.bg as ColorValue,
    eyebrow: priority.grail.text as ColorValue,
    iconColor: priority.grail.dot as ColorValue,
    iconBg: '#E5D2FF' as ColorValue,
  },
  rose: {
    bg: priority.high.bg as ColorValue,
    border: priority.high.bg as ColorValue,
    eyebrow: priority.high.text as ColorValue,
    iconColor: priority.high.dot as ColorValue,
    iconBg: '#FFCFD7' as ColorValue,
  },
  amber: {
    bg: battery.warningBg as ColorValue,
    border: battery.warningBg as ColorValue,
    eyebrow: battery.warningText as ColorValue,
    iconColor: battery.warningText as ColorValue,
    iconBg: accent.peachSoft as ColorValue,
  },
};

export type StatCapsuleProps = {
  icon?: ElementType;
  eyebrow?: string;
  value: string;
  subtext?: string;
  tone?: StatCapsuleTone;
  valueSelectable?: boolean;
  onPress?: () => void;
  style?: any;
};

export function StatCapsule({
  icon: IconProp,
  eyebrow,
  value,
  subtext,
  tone = 'default',
  valueSelectable = false,
  onPress,
  style,
}: StatCapsuleProps) {
  const t = TONES[tone];

  const baseStyle = [
    styles.capsule,
    { backgroundColor: t.bg, borderColor: t.border },
    style,
  ];

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        ...baseStyle,
        onPress ? { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] } : null,
      ]}
    >
      {IconProp ? (
        <View style={[styles.iconWrap, { backgroundColor: t.iconBg }]}>
          <IconProp size={16} color={t.iconColor as ColorValue} />
        </View>
      ) : null}
      <View style={styles.body}>
        {eyebrow ? (
          <ThemedText variant="micro" style={{ color: t.eyebrow, textTransform: 'uppercase', letterSpacing: 1.6 }}>
            {eyebrow}
          </ThemedText>
        ) : null}
        <ThemedText variant="title2" style={{ color: colors.textPrimary, fontWeight: '900' }} selectable={valueSelectable}>
          {value}
        </ThemedText>
        {subtext ? (
          <ThemedText variant="caption" color="tertiary" numberOfLines={1} style={{ fontWeight: '700' }}>
            {subtext}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  capsule: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
    boxShadow: shadows.subtle,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});

export default StatCapsule;
