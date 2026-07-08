import React, { useRef } from 'react';
import { Animated, Pressable, PressableProps, Platform, StyleProp, ViewStyle, GestureResponderEvent, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../design/theme';

type Haptic = 'light' | 'medium' | 'selection' | 'success' | 'warning';

interface Props extends Omit<PressableProps, 'style' | 'onPress'> {
  style?: StyleProp<ViewStyle>;
  /** Escala ao pressionar (1 = sem efeito). Padrão: theme.motion.scalePressed. */
  scaleTo?: number;
  /** Vibração ao tocar — deixe vazio pra ações neutras (navegar, abrir detalhe). */
  haptic?: Haptic;
  /** Cor do ripple no Android (ignorado no iOS). */
  rippleColor?: string;
  disabled?: boolean;
  onPress?: (e: GestureResponderEvent) => void;
  children: React.ReactNode;
}

const HAPTICS: Record<Haptic, () => Promise<void>> = {
  light:     () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  medium:    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  selection: () => Haptics.selectionAsync(),
  success:   () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  warning:   () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
};

/**
 * Substituto do TouchableOpacity com feedback "premium": leve scale + fade ao pressionar
 * (todas as plataformas) e ripple nativo no Android. Discreto por padrão — sem vibração,
 * a menos que `haptic` seja passado explicitamente para ações que realmente mudam estado.
 */
export function AnimatedPressable({
  style, scaleTo = theme.motion.scalePressed, haptic, rippleColor, disabled, onPress, children, ...rest
}: Props) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const animate = (toValue: number) => {
    Animated.timing(pressAnim, {
      toValue, duration: theme.motion.fast, useNativeDriver: true,
    }).start();
  };

  const scale = pressAnim.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] });
  const opacity = pressAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.85] });

  const handlePress = (e: GestureResponderEvent) => {
    if (disabled) return;
    if (haptic) HAPTICS[haptic]();
    onPress?.(e);
  };

  // O Pressable externo recebe o `style` completo (fundo, borda, tamanho, participação no
  // flex do pai). Mas ele só tem UM filho (o Animated.View abaixo) — então propriedades que
  // organizam os FILHOS reais (ícone, texto, seta...) como flexDirection/alignItems/gap
  // precisam ser repassadas pro Animated.View, senão os filhos caem no padrão "coluna" do RN.
  const flatStyle = (StyleSheet.flatten(style) ?? {}) as ViewStyle;
  const { flexDirection, alignItems, justifyContent, flexWrap, gap, rowGap, columnGap } = flatStyle;
  const innerLayoutStyle = { flexDirection, alignItems, justifyContent, flexWrap, gap, rowGap, columnGap };

  return (
    <Pressable
      style={style}
      onPressIn={() => !disabled && animate(1)}
      onPressOut={() => animate(0)}
      onPress={handlePress}
      disabled={disabled}
      android_ripple={Platform.OS === 'android' && !disabled ? { color: rippleColor ?? 'rgba(255,255,255,0.08)' } : undefined}
      {...rest}
    >
      <Animated.View style={[innerLayoutStyle, { transform: [{ scale }], opacity: Animated.multiply(opacity, disabled ? 0.5 : 1) }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
