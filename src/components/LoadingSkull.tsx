import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Text } from 'react-native';
import { theme } from '../design/theme';

/** Caveira dourada com respiração + glow suave, usada no primeiro carregamento de telas principais. */
export function LoadingSkull({ label }: { label?: string }) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.4] });
  const logoOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.glow, { opacity: glowOpacity, transform: [{ scale }] }]} />
      <Animated.Image
        source={require('../../assets/logo.png')}
        style={[styles.logo, { opacity: logoOpacity, transform: [{ scale }] }]}
        resizeMode="contain"
      />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, gap: 16 },
  glow: {
    position: 'absolute', width: 150, height: 150, borderRadius: 75,
    backgroundColor: theme.colors.gold,
  },
  logo: { width: 96, height: 96 },
  label: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted,
  },
});
