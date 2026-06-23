import { createNavigationContainerRef, CommonActions } from '@react-navigation/native';
import type { RootStackParamList } from './params';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateTo<K extends keyof RootStackParamList>(
  name: K,
  params?: RootStackParamList[K]
) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name as any, params as any);
  }
}

export const openVariableExpenseModal = () => navigateTo('ModalVariableExpense');
export const openNotificationsModal   = () => navigateTo('ModalNotifications');
