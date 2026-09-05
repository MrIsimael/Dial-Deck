import type { TextStyle } from 'react-native';
import { colors } from './colors';

export const type = {
  display: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  } satisfies TextStyle,
  title1: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.2,
    color: colors.textPrimary,
  } satisfies TextStyle,
  title2: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
    letterSpacing: 0,
    color: colors.textPrimary,
  } satisfies TextStyle,
  headline: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: 0,
    color: colors.textPrimary,
  } satisfies TextStyle,
  body: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500',
    letterSpacing: 0,
    color: colors.textPrimary,
  } satisfies TextStyle,
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
    color: colors.textSecondary,
  } satisfies TextStyle,
  eyebrow: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '800',
    letterSpacing: 1.6,
    color: colors.textTertiary,
  } satisfies TextStyle,
  micro: {
    fontSize: 8.5,
    lineHeight: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.textSecondary,
  } satisfies TextStyle,
} as const;

export type TypographyVariant = keyof typeof type;
