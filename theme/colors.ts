import { Platform } from 'react-native';
import { Color } from 'expo-router';

const WARM_INK = '#1A1510';
const CHARCOAL_INK = '#0F0B07';
const CHARCOAL_DEEP = '#050301';
const WARM_PEACH = '#FF8A3D';
const WARM_PEACH_SOFT = '#FFE9D6';
const WARM_PEACH_CREAM = '#FFF4EB';
const WARM_PEACH_INK = '#C44A12';
const WARM_PEACH_TINT = '#FF7A28';

const WARM_GREY_100 = '#FDFBF7';
const WARM_GREY_200 = '#F7F0E6';
const WARM_GREY_300 = '#EDE5D7';
const WARM_GREY_400 = '#D9CDB8';
const WARM_GREY_500 = '#8B7F6C';
const WARM_GREY_600 = '#524A3E';
const WARM_GREY_700 = '#2A241C';

const WARM_VIOLET_BG = '#F3EAFF';
const WARM_VIOLET_TEXT = '#5B1FB0';
const WARM_VIOLET_DOT = '#8A2BE2';

const WARM_ROSE_BG = '#FFE9ED';
const WARM_ROSE_TEXT = '#9B1A38';
const WARM_ROSE_DOT = '#F54768';

const WARM_MINT_BG = '#E7FBEF';
const WARM_MINT_TEXT = '#136B38';
const WARM_MINT_DOT = '#25C26A';

const WARM_AMBER_BG = WARM_PEACH_CREAM;
const WARM_AMBER_TEXT = WARM_PEACH_INK;
const WARM_AMBER_DOT = WARM_PEACH_TINT;

export const colors = {
  label: Platform.select({
    ios: Color.ios.label,
    android: Color.android.dynamic.onSurface,
    default: WARM_INK,
  })!,
  secondaryLabel: Platform.select({
    ios: Color.ios.secondaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: WARM_GREY_600,
  })!,
  tertiaryLabel: Platform.select({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: WARM_GREY_500,
  })!,
  separator: Platform.select({
    ios: Color.ios.separator,
    android: Color.android.dynamic.outlineVariant,
    default: WARM_GREY_400,
  })!,

  systemBackground: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.dynamic.surface,
    default: WARM_GREY_100,
  })!,
  secondarySystemBackground: Platform.select({
    ios: Color.ios.secondarySystemBackground,
    android: Color.android.dynamic.surfaceVariant,
    default: WARM_GREY_200,
  })!,
  tertiarySystemBackground: Platform.select({
    ios: Color.ios.tertiarySystemBackground,
    android: Color.android.dynamic.surfaceContainerHigh,
    default: WARM_GREY_300,
  })!,
  groupedBackground: Platform.select({
    ios: Color.ios.systemGroupedBackground,
    android: Color.android.dynamic.surfaceDim,
    default: WARM_GREY_200,
  })!,
  systemFill: Platform.select({
    ios: Color.ios.systemFill,
    android: Color.android.dynamic.outlineVariant,
    default: WARM_GREY_400,
  })!,
  secondarySystemFill: Platform.select({
    ios: Color.ios.secondarySystemFill,
    android: Color.android.dynamic.surfaceContainerHighest,
    default: WARM_GREY_300,
  })!,
  translucentOverlay: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.dynamic.surface,
    default: WARM_GREY_100,
  })!,

  textPrimary: Platform.select({
    ios: Color.ios.label,
    android: Color.android.dynamic.onSurface,
    default: CHARCOAL_INK,
  })!,
  textSecondary: Platform.select({
    ios: Color.ios.secondaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: WARM_GREY_600,
  })!,
  textTertiary: Platform.select({
    ios: Color.ios.tertiaryLabel,
    android: Color.android.dynamic.onSurfaceVariant,
    default: WARM_GREY_500,
  })!,
  divider: Platform.select({
    ios: Color.ios.separator,
    android: Color.android.dynamic.outlineVariant,
    default: WARM_GREY_400,
  })!,
  surfacePrimary: Platform.select({
    ios: Color.ios.systemBackground,
    android: Color.android.dynamic.surface,
    default: WARM_GREY_100,
  })!,
  surfaceSecondary: Platform.select({
    ios: Color.ios.secondarySystemBackground,
    android: Color.android.dynamic.surfaceVariant,
    default: WARM_GREY_200,
  })!,
  surfaceTertiary: Platform.select({
    ios: Color.ios.tertiarySystemBackground,
    android: Color.android.dynamic.surfaceContainerHigh,
    default: WARM_GREY_300,
  })!,
  surfaceCanvas: Platform.select({
    ios: Color.ios.systemGroupedBackground,
    android: Color.android.dynamic.surfaceDim,
    default: '#F5EEE1',
  })!,

  chromeInk: CHARCOAL_DEEP,
  chromeSurface: CHARCOAL_INK,
  chromeText: '#FFFBF2',
  chromeTextDim: '#B8AD9B',

  systemBlue: Platform.select({
    ios: Color.ios.systemBlue,
    android: Color.android.dynamic.primary,
    default: '#1D4ED8',
  })!,
  systemGreen: Platform.select({
    ios: Color.ios.systemGreen,
    android: Color.android.dynamic.primary,
    default: WARM_MINT_TEXT,
  })!,
  systemRed: Platform.select({
    ios: Color.ios.systemRed,
    android: Color.android.dynamic.error,
    default: WARM_ROSE_TEXT,
  })!,
  systemOrange: Platform.select({
    ios: Color.ios.systemOrange,
    android: Color.android.dynamic.tertiary,
    default: WARM_PEACH,
  })!,
};

export const accent = {
  ink: CHARCOAL_INK,
  peach: WARM_PEACH,
  peachSoft: WARM_PEACH_SOFT,
  peachCream: WARM_PEACH_CREAM,
  peachTint: WARM_PEACH_TINT,
  peachInk: WARM_PEACH_INK,
  violet: WARM_VIOLET_TEXT,
  emerald: WARM_MINT_TEXT,
  rose: WARM_ROSE_TEXT,
};

export const battery = {
  goodBg: WARM_MINT_BG,
  goodBorder: WARM_MINT_BG,
  goodText: WARM_MINT_TEXT,
  warningBg: WARM_PEACH_SOFT,
  warningBorder: WARM_PEACH_SOFT,
  warningText: WARM_PEACH_INK,
  dangerBg: WARM_ROSE_BG,
  dangerBorder: WARM_ROSE_BG,
  dangerText: WARM_ROSE_TEXT,
};

export const priority = {
  grail: { bg: WARM_VIOLET_BG, text: WARM_VIOLET_TEXT, dot: WARM_VIOLET_DOT },
  high: { bg: WARM_ROSE_BG, text: WARM_ROSE_TEXT, dot: WARM_ROSE_DOT },
  medium: { bg: WARM_AMBER_BG, text: WARM_AMBER_TEXT, dot: WARM_AMBER_DOT },
  low: { bg: WARM_MINT_BG, text: WARM_MINT_TEXT, dot: WARM_MINT_DOT },
};
