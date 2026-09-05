import { Text, type TextProps } from 'react-native';
import { type, type TypographyVariant, colors } from '../theme';

type ThemedTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: 'primary' | 'secondary' | 'tertiary' | 'peach' | 'inherit';
};

export function ThemedText({
  variant = 'body',
  color = 'primary',
  style,
  ...props
}: ThemedTextProps) {
  const base = type[variant];
  let resolvedColor = base.color;
  if (color === 'secondary') resolvedColor = colors.textSecondary;
  else if (color === 'tertiary') resolvedColor = colors.textTertiary;
  else if (color === 'peach') resolvedColor = colors.systemOrange;
  return <Text style={[base, { color: resolvedColor }, style]} {...props} />;
}

export default ThemedText;
