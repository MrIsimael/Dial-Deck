import {
  type ReactNode,
  type ElementType,
} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type ColorValue,
  View,
} from 'react-native';
import {
  accent,
  colors,
  radius,
  shadows,
  spacing,
} from '../theme';
import { ThemedText } from './ThemedText';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'success'
  | 'destructive'
  | 'ink';

export type ButtonSize = 'sm' | 'md' | 'lg';

type VariantTokens = {
  backgroundColor: ColorValue;
  borderColor?: ColorValue;
  borderWidth?: number;
  textColor: ColorValue;
  shadow?: string;
};

const VARIANTS: Record<ButtonVariant, VariantTokens> = {
  primary: {
    backgroundColor: accent.peach as ColorValue,
    textColor: '#FFF7EC' as ColorValue,
    shadow: shadows.raised,
  },
  secondary: {
    backgroundColor: colors.surfacePrimary as ColorValue,
    borderColor: colors.divider as ColorValue,
    borderWidth: 1,
    textColor: colors.textPrimary as ColorValue,
    shadow: shadows.subtle,
  },
  ghost: {
    backgroundColor: 'transparent',
    textColor: colors.textPrimary as ColorValue,
  },
  success: {
    backgroundColor: accent.emerald as ColorValue,
    textColor: '#F6FFFA' as ColorValue,
    shadow: shadows.soft,
  },
  destructive: {
    backgroundColor: accent.rose as ColorValue,
    textColor: '#FFF1F3' as ColorValue,
    shadow: shadows.soft,
  },
  ink: {
    backgroundColor: colors.chromeSurface as ColorValue,
    textColor: colors.chromeText as ColorValue,
    shadow: shadows.chrome,
  },
};

const SIZES: Record<ButtonSize, { paddingVertical: number; paddingHorizontal: number; textVariant: 'caption' | 'headline' | 'title2' | 'body'; iconGap: number; minHeight: number; borderRadius: number; iconSize: number }> = {
  sm: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    textVariant: 'caption',
    iconGap: spacing.xs,
    minHeight: 36,
    borderRadius: radius.pill,
    iconSize: 15,
  },
  md: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    textVariant: 'headline',
    iconGap: spacing.sm,
    minHeight: 50,
    borderRadius: radius.pill,
    iconSize: 19,
  },
  lg: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxxl,
    textVariant: 'headline',
    iconGap: spacing.md,
    minHeight: 60,
    borderRadius: radius.pill,
    iconSize: 22,
  },
};

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  title?: string;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  icon?: ElementType;
  iconColor?: string;
  children?: ReactNode;
  accessibilityLabel?: string;
  fullWidth?: boolean;
};

export function Button({
  variant = 'primary',
  size = 'md',
  title,
  loading = false,
  disabled = false,
  onPress,
  style,
  icon: IconProp,
  iconColor,
  children,
  accessibilityLabel,
  fullWidth = false,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const s = SIZES[size];
  const textColor = iconColor ?? v.textColor;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: v.backgroundColor,
        minHeight: s.minHeight,
        paddingVertical: s.paddingVertical,
        paddingHorizontal: s.paddingHorizontal,
        borderRadius: s.borderRadius,
          borderCurve: 'continuous',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: s.iconGap,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
          borderWidth: v.borderWidth,
          borderColor: v.borderColor,
          boxShadow: v.shadow,
        },
        fullWidth && { width: '100%' },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.textColor as string} />
      ) : (
        <>
          {IconProp ? <IconProp size={s.iconSize} color={textColor} /> : null}
          {title ? (
            <ThemedText
              variant={s.textVariant as any}
              style={{ color: v.textColor, fontWeight: '900', letterSpacing: 0.2 }}
            >
              {title}
            </ThemedText>
          ) : null}
          {children ?? null}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  variant = 'secondary',
  size = 'md',
  onPress,
  style,
  icon: IconProp,
  disabled = false,
  accessibilityLabel,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  icon: ElementType;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const v = VARIANTS[variant];
  const dim = size === 'sm' ? 38 : size === 'md' ? 48 : 58;
  const iconSize = size === 'sm' ? 17 : size === 'md' ? 21 : 26;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: v.backgroundColor,
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.92 : 1 }],
          borderWidth: v.borderWidth,
          borderColor: v.borderColor,
          boxShadow: variant === 'primary' || variant === 'ink' || variant === 'success' ? shadows.raised : shadows.subtle,
        },
        style,
      ]}
    >
      <IconProp size={iconSize} color={v.textColor} />
    </Pressable>
  );
}

export default Button;
