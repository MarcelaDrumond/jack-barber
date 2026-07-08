import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { theme } from '../design/theme';

interface Props {
  width?: number | `${number}%`;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Placeholder com pulso suave, pra mostrar durante o primeiro carregamento de uma tela. */
export function Skeleton({ width = '100%', height = 16, radius = theme.radius.sm, style }: Props) {
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1,   duration: theme.motion.slow, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: theme.motion.slow, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: radius, backgroundColor: theme.colors.bgInput, opacity: pulse },
        style,
      ]}
    />
  );
}

/** Formato de um SummaryCard, pra usar como placeholder enquanto o resumo financeiro carrega. */
export function SkeletonCard() {
  return (
    <Animated.View style={{ flex: 1, minWidth: 140, backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg, padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.border, gap: 10 }}>
      <Skeleton width={40} height={40} radius={20} />
      <Skeleton width="60%" height={11} />
      <Skeleton width="80%" height={18} />
    </Animated.View>
  );
}
