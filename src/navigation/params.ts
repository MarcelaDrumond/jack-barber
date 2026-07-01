export type RootStackParamList = {
  OnboardingWelcome:          undefined;
  OnboardingSetup:            undefined;
  MainTabs:                   undefined;
  ModalVariableExpense:       undefined;
  ModalVariableExpenseEdit:   { expenseId: string };
  ModalSaleDetail:            { saleId: string };
  ModalSaleEdit:              { saleId: string };
  ModalNotifications:         undefined;
};

export type MainTabParamList = {
  TabDashboard: undefined;
  TabPDV:       undefined;
  TabCaixa:     undefined;
  TabReports:   undefined;
  TabSettings:  undefined;
};

export type DashboardStackParamList = {
  DashboardIndex: undefined;
  InsightDetail:  { indicador: string };
};

export type PDVStackParamList = {
  PDVIndex:    undefined;
  SaleSuccess: { saleId: string; totalCentavos: number };
  Vendas:      undefined;
};

export type CaixaStackParamList = {
  CaixaIndex:    undefined;
  CaixaDetail:   { period: 'TODAY' | 'WEEK' | 'MONTH' | 'CUSTOM'; start?: string; end?: string };
  SaidasAvulsas: undefined;
};

export type ReportsStackParamList = {
  ReportsIndex: undefined;
  Heatmap:      undefined;
  PDFPreview:   undefined;
  Goals:        undefined;
};

export type SettingsStackParamList = {
  SettingsIndex:  undefined;
  Services:       undefined;
  ServiceForm:    { serviceId?: string };
  Products:       undefined;
  ProductForm:    { productId?: string };
  FixedCosts:     undefined;
  FixedCostForm:  { fixedCostId?: string };
  ExpenseCycles:  { fixedCostId: string };
  ClosedDays:     undefined;
  Backup:         undefined;
  Alerts:         undefined;
  GoalSettings:   undefined;
};
