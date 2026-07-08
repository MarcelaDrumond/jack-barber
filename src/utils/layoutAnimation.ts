import { LayoutAnimation, Platform, UIManager } from 'react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const SUBTLE_PRESET = {
  duration: 220,
  update: { type: LayoutAnimation.Types.easeInEaseOut },
  delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
};

/** Anima a próxima mudança de estado que remove/insere itens de uma lista — chame logo antes do setState. */
export function animateListChange(): void {
  LayoutAnimation.configureNext(SUBTLE_PRESET);
}
