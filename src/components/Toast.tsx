import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUIStore } from '../store/uiStore';
import { theme } from '../design/theme';

const COLORS = {
  success: theme.colors.success,
  error:   theme.colors.danger,
  warning: theme.colors.warning,
  info:    theme.colors.info,
};
const ICONS: Record<string, string> = {
  success: 'checkmark-circle',
  error:   'close-circle',
  warning: 'warning',
  info:    'information-circle',
};

export function ToastOverlay() {
  const toasts = useUIStore((s) => s.activeToasts);
  const insets = useSafeAreaInsets();
  if (!toasts.length) return null;
  return (
    <View style={[styles.container, { bottom: insets.bottom + 80 }]} pointerEvents="none">
      {toasts.map((t) => (
        <View key={t.id} style={[styles.toast, { borderLeftColor: COLORS[t.type] }]}>
          <Ionicons name={ICONS[t.type] as any} size={20} color={COLORS[t.type]} />
          <Text style={styles.message}>{t.message}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute', left: 16, right: 16,
    zIndex: 9999, gap: 8,
  },
  toast: {
    backgroundColor: theme.colors.bgSecondary,
    borderLeftWidth: 4, borderRadius: theme.radius.md,
    paddingVertical: 12, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 10,
  },
  message: {
    color: theme.colors.textPrimary, fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.sm, flex: 1,
  },
});
