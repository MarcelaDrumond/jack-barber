import React from 'react';
import { View, Text, StyleSheet, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { FadeInView } from '../../components/FadeInView';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'OnboardingWelcome'> };

const { width } = Dimensions.get('window');

export default function OnboardingWelcomeScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <FadeInView style={styles.content}>
        <View style={styles.logoWrap}>
          <Image
            source={require('../../../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>Jack Barber</Text>
        <Text style={styles.subtitle}>Gestão financeira e operacional{'\n'}da sua barbearia</Text>
        <View style={styles.features}>
          {[
            ['💰', 'Controle total do caixa'],
            ['🎯', 'Metas diárias e mensais'],
            ['📊', 'Relatórios executivos em PDF'],
            ['⚡', '100% offline — sem internet'],
          ].map(([icon, text]) => (
            <View key={text} style={styles.feature}>
              <Text style={styles.featureIcon}>{icon}</Text>
              <Text style={styles.featureText}>{text}</Text>
            </View>
          ))}
        </View>
      </FadeInView>
      <View style={styles.footer}>
        <AnimatedPressable
          style={styles.btn}
          onPress={() => navigation.navigate('OnboardingSetup')}
          haptic="light"
        >
          <Text style={styles.btnText}>Começar agora</Text>
        </AnimatedPressable>
        <Text style={styles.hint}>Tradição · Estilo · Respeito</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xl },
  logoWrap: {
    width: width * 0.55, height: width * 0.55,
    alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.xl,
  },
  logo: { width: '100%', height: '100%' },
  title: {
    fontFamily: theme.fonts.title, fontSize: 36, color: theme.colors.gold,
    textAlign: 'center', marginBottom: theme.spacing.sm,
    letterSpacing: 2,
  },
  subtitle: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary, textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  features: { gap: 12, width: '100%' },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: { fontSize: 22 },
  featureText: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.md, color: theme.colors.textSecondary },
  footer: { padding: theme.spacing.xl, gap: 16 },
  btn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 16, alignItems: 'center',
  },
  btnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.lg, color: '#000' },
  hint: {
    textAlign: 'center', fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.xs, color: theme.colors.textMuted,
    letterSpacing: 1,
  },
});
