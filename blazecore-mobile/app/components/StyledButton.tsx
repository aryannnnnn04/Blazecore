import React from 'react';
import { Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Colors, Radius, Spacing } from '../../constants/theme';

type Props = {
  onPress?: () => void;
  children?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: any;
  contentStyle?: any;
  variant?: 'primary' | 'secondary' | 'ghost';
};

const StyledButton: React.FC<Props> = ({
  onPress,
  children,
  loading = false,
  disabled = false,
  style,
  contentStyle,
  variant = 'primary',
}) => {
  const bgColor = disabled
    ? Colors.borderLight
    : variant === 'primary'
      ? Colors.accent
      : variant === 'secondary'
        ? Colors.bgSecondary
        : 'transparent';

  const txtColor = disabled
    ? Colors.textMuted
    : variant === 'primary'
      ? '#FFFFFF'
      : variant === 'secondary'
        ? Colors.textPrimary
        : Colors.accent;

  const borderColor = disabled
    ? Colors.borderLight
    : variant === 'ghost'
      ? 'transparent'
      : variant === 'secondary'
        ? Colors.border
        : 'transparent';

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      android_ripple={{ color: 'rgba(196, 149, 106, 0.2)' }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed && variant === 'primary' ? Colors.accentDark : bgColor,
          borderColor: borderColor,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={txtColor} style={{ marginRight: 8 }} />
      ) : null}
      {typeof children === 'string' ? (
        <Text style={[styles.text, { color: txtColor }]}>{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderWidth: 1,
    elevation: 1,
    shadowColor: Colors.shadowMd,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  text: {
    fontWeight: '600',
    fontSize: 14,
  },
});

export default StyledButton;
