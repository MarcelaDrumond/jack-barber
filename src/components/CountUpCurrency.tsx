import React, { useEffect, useRef, useState } from 'react';
import { Text, TextStyle, StyleProp, Animated } from 'react-native';
import { formatBRL } from '../utils/currency';
import { theme } from '../design/theme';

interface Props {
  valueCentavos: number;
  style?: StyleProp<TextStyle>;
}

/** Anima a troca de um valor monetário com contagem suave, em vez de trocar o texto de uma vez. */
export function CountUpCurrency({ valueCentavos, style }: Props) {
  const anim = useRef(new Animated.Value(valueCentavos)).current;
  const [display, setDisplay] = useState(valueCentavos);

  useEffect(() => {
    const id = anim.addListener(({ value }) => setDisplay(Math.round(value)));
    Animated.timing(anim, { toValue: valueCentavos, duration: theme.motion.slow, useNativeDriver: false }).start();
    return () => anim.removeListener(id);
  }, [valueCentavos, anim]);

  return <Text style={style}>{formatBRL(display)}</Text>;
}
