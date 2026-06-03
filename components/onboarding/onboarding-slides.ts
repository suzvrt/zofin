import type { ComponentProps } from 'react';
import type { MaterialIcons } from '@expo/vector-icons';

import { APP_DISPLAY_NAME } from '@/constants/branding';

type MaterialIconName = ComponentProps<typeof MaterialIcons>['name'];

export type OnboardingSlideVisual = 'brand-logo' | 'icon';

export type OnboardingSlideData = {
  id: string;
  title: string;
  body: string;
  visual: OnboardingSlideVisual;
  icon?: MaterialIconName;
};

export const ONBOARDING_SLIDES: OnboardingSlideData[] = [
  {
    id: 'welcome',
    title: `Bem-vindo ao ${APP_DISPLAY_NAME}`,
    body:
      'Seu painel diário: quanto pode gastar com tranquilidade até o próximo ciclo.',
    visual: 'brand-logo',
  },
  {
    id: 'plan',
    title: 'Seu Plano',
    body:
      'O número em destaque é o disponível para gastar — já descontando contas e faturas do período.',
    visual: 'icon',
    icon: 'insights',
  },
  {
    id: 'cycle',
    title: 'Ciclo financeiro',
    body:
      'Organize entre salários (ou mês calendário). Configure quando quiser — o app guia você.',
    visual: 'icon',
    icon: 'calendar-today',
  },
  {
    id: 'wallet',
    title: 'Carteira e lançamentos',
    body:
      'Cadastre contas e cartões. Use o botão + central para registrar gastos, receitas e transferências.',
    visual: 'icon',
    icon: 'add-circle-outline',
  },
];
