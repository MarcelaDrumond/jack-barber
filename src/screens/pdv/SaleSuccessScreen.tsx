import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PDVStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { formatBRL } from '../../utils/currency';
import { AnimatedPressable } from '../../components/AnimatedPressable';

type Props = NativeStackScreenProps<PDVStackParamList, 'SaleSuccess'>;

export default function SaleSuccessScreen({ navigation, route }: Props) {
  const { totalCentavos } = route.params;

  const cardAnim = useRef(new Animated.Value(0)).current;
  const checkAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.timing(cardAnim, {
      toValue: 1, duration: theme.motion.base, useNativeDriver: true,
    }).start();
    Animated.spring(checkAnim, {
      toValue: 1, delay: 120, friction: 5, tension: 140, useNativeDriver: true,
    }).start();

    const t = setTimeout(() => navigation.goBack(), 3000);
    return () => clearTimeout(t);
  }, [navigation, cardAnim, checkAnim]);

  const cardOpacity = cardAnim;
  const cardScale = cardAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  const checkScale = checkAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <View style={styles.overlay}>
      <Animated.View style={[styles.card, { opacity: cardOpacity, transform: [{ scale: cardScale }] }]}>
        <Animated.View style={[styles.iconWrap, { transform: [{ scale: checkScale }] }]}>
          <Ionicons name="checkmark-circle" size={72} color={theme.colors.success} />
        </Animated.View>
        <Text style={styles.title}>Venda Registrada!</Text>
        <Text style={styles.value}>{formatBRL(totalCentavos)}</Text>
        <Text style={styles.hint}>Voltando em instantes...</Text>
        <AnimatedPressable style={styles.btn} onPress={() => navigation.goBack()} haptic="light">
          <Text style={styles.btnText}>Fechar</Text>
        </AnimatedPressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center', justifyContent: 'center',
  },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.xl,
    padding: theme.spacing.xl, alignItems: 'center', gap: 16,
    borderWidth: 1, borderColor: theme.colors.success + '44', width: 300,
  },
  iconWrap: { marginBottom: 8 },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xxl, color: theme.colors.textPrimary },
  value: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xxxl, color: theme.colors.gold },
  hint: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  btn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 12, paddingHorizontal: 32, marginTop: 8,
  },
  btnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
});
