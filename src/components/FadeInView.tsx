import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { theme } from '../design/theme';

interface Props {
  style?: StyleProp<ViewStyle>;
  /** Atraso antes de começar a animar — útil pra escalonar itens de uma lista. */
  delay?: number;
  children: React.ReactNode;
}

/** Fade + leve subida ao montar. Usado no conteúdo das telas principais para uma entrada suave. */
export function FadeInView({ style, delay = 0, children }: Props) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(anim, {
      toValue: 1,
      duration: theme.motion.base,
      delay,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [anim, delay]);

  const opacity = anim;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
