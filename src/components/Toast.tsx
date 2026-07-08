import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUIStore } from '../store/uiStore';
import { theme } from '../design/theme';
import type { ToastConfig } from '../store/types';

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

function ToastItem({ toast }: { toast: ToastConfig }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: 1,
      friction: 8,
      tension: 100,
      useNativeDriver: true,
    }).start();

    const hideAt = (toast.duration ?? 2500) - theme.motion.base;
    const timer = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: theme.motion.base, useNativeDriver: true }).start();
    }, Math.max(hideAt, 0));
    return () => clearTimeout(timer);
  }, [anim, toast.duration]);

  const opacity = anim;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  return (
    <Animated.View style={[styles.toast, { borderLeftColor: COLORS[toast.type], opacity, transform: [{ translateY }] }]}>
      <Ionicons name={ICONS[toast.type] as any} size={20} color={COLORS[toast.type]} />
      <Text style={styles.message}>{toast.message}</Text>
    </Animated.View>
  );
}

export function ToastOverlay() {
  const toasts = useUIStore((s) => s.activeToasts);
  const insets = useSafeAreaInsets();
  if (!toasts.length) return null;
  return (
    <View style={[styles.container, { bottom: insets.bottom + 80 }]} pointerEvents="none">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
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
