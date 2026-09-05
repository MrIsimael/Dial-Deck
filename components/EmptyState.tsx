import type { ReactNode, ElementType } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, accent, radius, spacing, shadows } from '../theme';
import { ThemedText } from './ThemedText';
import { Button, type ButtonProps } from './Button';

export type EmptyStateProps = {
  icon: ElementType;
  title: string;
  description?: string;
  action?: ButtonProps;
  minHeight?: number;
  tone?: 'default' | 'peach';
  children?: ReactNode;
};

export function EmptyState({
  icon: IconProp,
  title,
  description,
  action,
  minHeight = 320,
  tone = 'peach',
  children,
}: EmptyStateProps) {
  const iconBg = tone === 'peach' ? accent.peachCream : colors.surfaceSecondary;
  const iconColor = tone === 'peach' ? accent.peach : colors.textSecondary;
  return (
    <View style={[styles.container, { minHeight }]}>
      <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
        <IconProp size={40} color={iconColor} />
      </View>
      <ThemedText variant="title1" style={{ marginTop: spacing.xl, textAlign: 'center' }}>
        {title}
      </ThemedText>
      {description ? (
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm, textAlign: 'center', paddingHorizontal: spacing.xl, fontWeight: '600' }}>
          {description}
        </ThemedText>
      ) : null}
      {children}
      {action ? (
        <View style={{ marginTop: spacing.xxxl }}>
          <Button {...action} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxxl,
    backgroundColor: colors.surfacePrimary,
    boxShadow: shadows.soft,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.subtle,
  },
});

export default EmptyState;
