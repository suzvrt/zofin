import type { MaterialIcons } from '@expo/vector-icons';

export type CategoryIcon = keyof typeof MaterialIcons.glyphMap;

export type Category = {
  id: number;
  name: string;
  icon: CategoryIcon | null;
  isSystem: boolean;
  active: boolean;
  createdAt: string;
};

export type CategoryInput = {
  name: string;
  icon?: CategoryIcon | null;
};

export type DefaultCategorySeed = {
  name: string;
  icon: CategoryIcon;
};
