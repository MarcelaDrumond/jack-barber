import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator }   from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet } from 'react-native';
import { navigationRef } from './navigationRef';
import type {
  RootStackParamList,
  MainTabParamList,
  DashboardStackParamList,
  PDVStackParamList,
  CaixaStackParamList,
  ReportsStackParamList,
  SettingsStackParamList,
} from './params';
import { useSettingsStore } from '../store/settingsStore';
import { useUIStore }       from '../store/uiStore';
import { theme } from '../design/theme';

import OnboardingWelcomeScreen from '../screens/onboarding/OnboardingWelcomeScreen';
import OnboardingSetupScreen   from '../screens/onboarding/OnboardingSetupScreen';
import DashboardScreen         from '../screens/dashboard/DashboardScreen';
import InsightDetailScreen     from '../screens/dashboard/InsightDetailScreen';
import DespesasPanelScreen     from '../screens/dashboard/DespesasPanelScreen';
import ContasAPagarScreen      from '../screens/dashboard/ContasAPagarScreen';
import DiasTrabalhadosScreen   from '../screens/dashboard/DiasTrabalhadosScreen';
import ItemBreakdownScreen     from '../screens/dashboard/ItemBreakdownScreen';
import PaymentDetailScreen     from '../screens/dashboard/PaymentDetailScreen';
import PDVScreen               from '../screens/pdv/PDVScreen';
import SaleSuccessScreen       from '../screens/pdv/SaleSuccessScreen';
import VendasScreen            from '../screens/pdv/VendasScreen';
import CaixaScreen             from '../screens/caixa/CaixaScreen';
import CaixaDetailScreen       from '../screens/caixa/CaixaDetailScreen';
import SaidasAvulsasScreen     from '../screens/caixa/SaidasAvulsasScreen';
import ReportsScreen           from '../screens/reports/ReportsScreen';
import HeatmapScreen           from '../screens/reports/HeatmapScreen';
import PDFPreviewScreen        from '../screens/reports/PDFPreviewScreen';
import GoalsScreen             from '../screens/reports/GoalsScreen';
import SettingsScreen          from '../screens/settings/SettingsScreen';
import ServicesScreen          from '../screens/settings/ServicesScreen';
import ServiceFormScreen       from '../screens/settings/ServiceFormScreen';
import ProductsScreen          from '../screens/settings/ProductsScreen';
import ProductFormScreen       from '../screens/settings/ProductFormScreen';
import FixedCostsScreen        from '../screens/settings/FixedCostsScreen';
import FixedCostFormScreen     from '../screens/settings/FixedCostFormScreen';
import ExpenseCyclesScreen     from '../screens/settings/ExpenseCyclesScreen';
import ClosedDaysScreen        from '../screens/settings/ClosedDaysScreen';
import BackupScreen            from '../screens/settings/BackupScreen';
import AlertsScreen            from '../screens/settings/AlertsScreen';
import GoalSettingsScreen      from '../screens/settings/GoalSettingsScreen';
import VariableExpenseModal     from '../screens/modals/VariableExpenseModal';
import VariableExpenseEditModal from '../screens/modals/VariableExpenseEditModal';
import SaleDetailModal          from '../screens/modals/SaleDetailModal';
import SaleEditModal            from '../screens/modals/SaleEditModal';
import NotificationsModal       from '../screens/modals/NotificationsModal';
import { ToastOverlay }        from '../components/Toast';

const Root  = createNativeStackNavigator<RootStackParamList>();
const Tab   = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator;

const DARK_HEADER = {
  headerStyle:          { backgroundColor: theme.colors.bgSecondary },
  headerTintColor:      theme.colors.gold,
  headerTitleStyle:     { fontFamily: theme.fonts.title, fontSize: theme.fontSize.lg },
  headerShadowVisible:  false,
};

function DashboardStack() {
  const S = Stack<DashboardStackParamList>();
  return (
    <S.Navigator screenOptions={DARK_HEADER}>
      <S.Screen name="DashboardIndex" component={DashboardScreen} options={{ headerShown: false }} />
    </S.Navigator>
  );
}

function PDVStack() {
  const S = Stack<PDVStackParamList>();
  return (
    <S.Navigator screenOptions={DARK_HEADER}>
      <S.Screen name="PDVIndex"    component={PDVScreen}        options={{ headerShown: false }} />
      <S.Screen name="SaleSuccess" component={SaleSuccessScreen}
                options={{ presentation: 'transparentModal', headerShown: false }} />
      <S.Screen name="Vendas"      component={VendasScreen}     options={{ title: 'Vendas Registradas' }} />
    </S.Navigator>
  );
}

function CaixaStack() {
  const S = Stack<CaixaStackParamList>();
  return (
    <S.Navigator screenOptions={DARK_HEADER}>
      <S.Screen name="CaixaIndex"    component={CaixaScreen}          options={{ title: 'Gestão de Caixa' }} />
      <S.Screen name="CaixaDetail"   component={CaixaDetailScreen}    options={{ title: 'Detalhes' }} />
      <S.Screen name="SaidasAvulsas" component={SaidasAvulsasScreen}  options={{ title: 'Saídas Avulsas' }} />
    </S.Navigator>
  );
}

function ReportsStack() {
  const S = Stack<ReportsStackParamList>();
  return (
    <S.Navigator screenOptions={DARK_HEADER}>
      <S.Screen name="ReportsIndex" component={ReportsScreen}   options={{ title: 'Relatórios' }} />
      <S.Screen name="Heatmap"      component={HeatmapScreen}   options={{ title: 'Mapa de Calor' }} />
      <S.Screen name="PDFPreview"   component={PDFPreviewScreen} options={{ title: 'Relatório PDF' }} />
      <S.Screen name="Goals"        component={GoalsScreen}     options={{ title: 'Metas' }} />
    </S.Navigator>
  );
}

function SettingsStack() {
  const S = Stack<SettingsStackParamList>();
  return (
    <S.Navigator screenOptions={DARK_HEADER}>
      <S.Screen name="SettingsIndex"  component={SettingsScreen}      options={{ title: 'Configurações' }} />
      <S.Screen name="Services"       component={ServicesScreen}      options={{ title: 'Serviços' }} />
      <S.Screen name="ServiceForm"    component={ServiceFormScreen}   options={{ presentation: 'modal', title: 'Serviço' }} />
      <S.Screen name="Products"       component={ProductsScreen}      options={{ title: 'Produtos' }} />
      <S.Screen name="ProductForm"    component={ProductFormScreen}   options={{ presentation: 'modal', title: 'Produto' }} />
      <S.Screen name="FixedCosts"     component={FixedCostsScreen}    options={{ title: 'Custos Fixos' }} />
      <S.Screen name="FixedCostForm"  component={FixedCostFormScreen} options={{ presentation: 'modal', title: 'Custo Fixo' }} />
      <S.Screen name="ExpenseCycles"  component={ExpenseCyclesScreen} options={{ title: 'Ciclos de Pagamento' }} />
      <S.Screen name="ClosedDays"     component={ClosedDaysScreen}    options={{ title: 'Dias Fechados' }} />
      <S.Screen name="Backup"         component={BackupScreen}        options={{ title: 'Backup & Restauração' }} />
      <S.Screen name="Alerts"         component={AlertsScreen}        options={{ title: 'Central de Alertas' }} />
      <S.Screen name="GoalSettings"   component={GoalSettingsScreen}  options={{ title: 'Configurar Metas' }} />
    </S.Navigator>
  );
}

function MainTabs() {
  const unread = useUIStore((s) => s.unreadNotificationsCount);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.bgSecondary,
          borderTopColor: theme.colors.gold + '33',
          height: 62,
          paddingBottom: 8,
        },
        tabBarActiveTintColor:   theme.colors.gold,
        tabBarInactiveTintColor: '#555',
        tabBarLabelStyle: { fontFamily: theme.fonts.body, fontSize: 10 },
        tabBarIcon: ({ color, size, focused }) => {
          const icons: Record<string, string> = {
            TabDashboard: focused ? 'grid'         : 'grid-outline',
            TabPDV:       focused ? 'cart'         : 'cart-outline',
            TabCaixa:     focused ? 'wallet'       : 'wallet-outline',
            TabReports:   focused ? 'bar-chart'    : 'bar-chart-outline',
            TabSettings:  focused ? 'settings'     : 'settings-outline',
          };
          const icon = (icons[route.name] ?? 'ellipse') as any;
          return (
            <View>
              <Ionicons name={icon} size={size} color={color} />
              {route.name === 'TabSettings' && unread > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
                </View>
              )}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="TabDashboard" component={DashboardStack} options={{ tabBarLabel: 'Dashboard' }} />
      <Tab.Screen name="TabPDV"       component={PDVStack}       options={{ tabBarLabel: 'PDV' }} />
      <Tab.Screen name="TabCaixa"     component={CaixaStack}     options={{ tabBarLabel: 'Caixa' }} />
      <Tab.Screen name="TabReports"   component={ReportsStack}   options={{ tabBarLabel: 'Relatórios' }} />
      <Tab.Screen name="TabSettings"  component={SettingsStack}  options={{ tabBarLabel: 'Config.' }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const onboardingCompleto = useSettingsStore((s) => s.onboardingCompleto);
  return (
    <NavigationContainer ref={navigationRef}>
      <Root.Navigator screenOptions={{ headerShown: false }}>
        {!onboardingCompleto ? (
          <>
            <Root.Screen name="OnboardingWelcome" component={OnboardingWelcomeScreen} />
            <Root.Screen name="OnboardingSetup"   component={OnboardingSetupScreen} />
          </>
        ) : (
          <Root.Screen name="MainTabs" component={MainTabs} />
        )}
        <Root.Group screenOptions={{ presentation: 'modal' }}>
          <Root.Screen name="ModalVariableExpense"     component={VariableExpenseModal}     options={{ title: 'Saída Avulsa', ...DARK_HEADER }} />
          <Root.Screen name="ModalVariableExpenseEdit" component={VariableExpenseEditModal} options={{ title: 'Editar Saída', ...DARK_HEADER }} />
          <Root.Screen name="ModalSaleDetail"          component={SaleDetailModal}          options={{ title: 'Detalhe da Venda', ...DARK_HEADER }} />
          <Root.Screen name="ModalSaleEdit"            component={SaleEditModal}            options={{ title: 'Editar Venda', ...DARK_HEADER }} />
          <Root.Screen name="ModalNotifications"       component={NotificationsModal}       options={{ title: 'Notificações', ...DARK_HEADER }} />
          <Root.Screen name="ModalInsightDetail"       component={InsightDetailScreen}      options={{ title: 'Detalhe', ...DARK_HEADER }} />
          <Root.Screen name="ModalDespesas"            component={DespesasPanelScreen}      options={{ title: 'Despesas', ...DARK_HEADER }} />
          <Root.Screen name="ModalContasAPagar"        component={ContasAPagarScreen}       options={{ title: 'Contas a Pagar', ...DARK_HEADER }} />
          <Root.Screen name="ModalDiasTrabalhados"     component={DiasTrabalhadosScreen}    options={{ title: 'Dias Trabalhados', ...DARK_HEADER }} />
          <Root.Screen name="ModalItemBreakdown"       component={ItemBreakdownScreen}      options={{ title: 'Itens Vendidos', ...DARK_HEADER }} />
          <Root.Screen name="ModalPaymentDetail"       component={PaymentDetailScreen}      options={{ title: 'Forma de Pagamento', ...DARK_HEADER }} />
        </Root.Group>
      </Root.Navigator>
      <ToastOverlay />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute', top: -4, right: -8,
    backgroundColor: theme.colors.gold, borderRadius: 9,
    minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#000', fontSize: 10, fontFamily: theme.fonts.bodyBold,
  },
});
