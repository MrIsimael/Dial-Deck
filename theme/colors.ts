import { Platform } from 'react-native';
import { Color } from 'expo-router';

export const colors = {
  label: Platform.select({
    ios: Color.ios.label,
    android: Color.android.dynamic.onSurface,
    default: '#171717',
  })!,
  secondaryLabel: Platform.select({
    ios: Color.ios.secondaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: '#737373',
  })!,
  tertiaryLabel: Platform.select({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: '#A3A3A3',
  })!,
  separator: Platform.select({
    ios: Color.ios.separator,
    android: Color.android.dynamic.outlineVariant,
    default: '#E8E5E0',
  })!,
  systemBackground: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.dynamic.surface,
    default: '#FFFFFF',
  })!,
  secondarySystemBackground: Platform.select({
    ios: Color.ios.secondarySystemBackground,
    android: Color.android.dynamic.surfaceVariant,
    default: '#F4F2EE',
  })!,
  tertiarySystemBackground: Platform.select({
    ios: Color.ios.tertiarySystemBackground,
    android: Color.android.dynamic.surfaceContainerHigh,
    default: '#F9F8F6',
  })!,
  groupedBackground: Platform.select({
    ios: Color.ios.systemGroupedBackground,
    android: Color.android.dynamic.surfaceDim,
    default: '#F4F2EE',
  })!,
  systemBlue: Platform.select({
    ios: Color.ios.systemBlue,
    android: Color.android.dynamic.primary,
    default: '#007aff',
  })!,
  systemGreen: Platform.select({
    ios: Color.ios.systemGreen,
    android: Color.android.dynamic.primary,
    default: '#059669',
  })!,
  systemRed: Platform.select({
    ios: Color.ios.systemRed,
    android: Color.android.dynamic.error,
    default: '#BE123C',
  })!,
  systemOrange: Platform.select({
    ios: Color.ios.systemOrange,
    android: Color.android.dynamic.tertiary,
    default: '#B45309',
  })!,
  systemFill: Platform.select({
    ios: Color.ios.systemFill,
    android: Color.android.dynamic.outlineVariant,
    default: '#E5E2DC',
  })!,
  secondarySystemFill: Platform.select({
    ios: Color.ios.secondarySystemFill,
    android: Color.android.dynamic.surfaceContainerHighest,
    default: '#EFECE6',
  })!,
  translucentOverlay: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.dynamic.surface,
    default: '#FFFFFF',
  })!,
};

export const accent = {
  onyx: '#171717',
  amber: '#9A3412',
  emerald: '#047857',
  cobalt: '#1D4ED8',
  violet: '#7E22CE',
  crimson: '#BE123C',
};

export const battery = {
  goodBg: '#D1FAE5',
  goodBorder: '#A7F3D0',
  goodText: '#047857',
  warningBg: '#FEF3C7',
  warningBorder: '#FDE68A',
  warningText: '#B45309',
  dangerBg: '#FFE4E6',
  dangerBorder: '#FECDD3',
  dangerText: '#BE123C',
};

export const priority = {
  grail: { bg: '#F3E8FF', text: '#7E22CE', dot: '#A855F7' },
  high: { bg: '#FFE4E6', text: '#BE123C', dot: '#F43F5E' },
  medium: { bg: '#FEF9C3', text: '#854D0E', dot: '#EAB308' },
  low: { bg: '#DCFCE7', text: '#166534', dot: '#22C55E' },
};
