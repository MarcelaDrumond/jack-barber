import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  route: string;
  color: string;
  size: number;
  focused: boolean;
  unread?: number;
}

const ICON_MAP: Record<string, [string, string]> = {
  TabDashboard: ['grid',      'grid-outline'],
  TabPDV:       ['cart',      'cart-outline'],
  TabCaixa:     ['wallet',    'wallet-outline'],
  TabReports:   ['bar-chart', 'bar-chart-outline'],
  TabSettings:  ['settings',  'settings-outline'],
};

export default function TabBarIcon({ route, color, size, focused }: Props) {
  const [activeIcon, inactiveIcon] = ICON_MAP[route] ?? ['ellipse', 'ellipse-outline'];
  return (
    <View>
      <Ionicons name={(focused ? activeIcon : inactiveIcon) as any} size={size} color={color} />
    </View>
  );
}
