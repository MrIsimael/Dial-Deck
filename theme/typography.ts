import type { TextStyle } from 'react-native';
import { colors } from './colors';

export const type = {
  display: {
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '900',
    letterSpacing: -1.2,
    color: colors.textPrimary,
  } satisfies TextStyle,
  title1: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
    letterSpacing: -0.6,
    color: colors.textPrimary,
  } satisfies TextStyle,
  title2: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.1,
    color: colors.textPrimary,
  } satisfies TextStyle,
  headline: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    letterSpacing: -0.05,
    color: colors.textPrimary,
  } satisfies TextStyle,
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    letterSpacing: 0,
    color: colors.textPrimary,
  } satisfies TextStyle,
  caption: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '700',
    letterSpacing: 0.15,
    color: colors.textSecondary,
  } satisfies TextStyle,
  eyebrow: {
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: '900',
    letterSpacing: 2.0,
    color: colors.textTertiary,
  } satisfies TextStyle,
  micro: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '900',
    letterSpacing: 1.0,
    color: colors.textSecondary,
  } satisfies TextStyle,
} as const;

export type TypographyVariant = keyof typeof type;
