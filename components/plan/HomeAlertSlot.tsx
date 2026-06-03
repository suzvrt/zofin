import React, { useEffect } from 'react';
import { LayoutAnimation } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { HOME_ALERT } from '@/constants/animation';

const enter = FadeInDown.duration(HOME_ALERT.enterMs)
  .springify()
  .damping(HOME_ALERT.springDamping);

type Props = {
  visible: boolean;
  children: React.ReactNode;
};

/** Anima entrada/saída de alertas na home — empurra o conteúdo com LayoutAnimation + fade/slide. */
export function animateHomeAlertLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

export function HomeAlertSlot({ visible, children }: Props) {
  useEffect(() => {
    if (visible) animateHomeAlertLayout();
  }, [visible]);

  if (!visible) return null;

  return <Animated.View entering={enter}>{children}</Animated.View>;
}
