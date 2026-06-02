import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListItem } from '@/components/list/GroupedListItem';
import { GroupedListRow } from '@/components/list/GroupedListRow';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import type { ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { RecurringBillTemplate } from '@/types/recurring-bills';

type Props = {
  templates: RecurringBillTemplate[];
  onPress: (template: RecurringBillTemplate) => void;
  onDelete: (template: RecurringBillTemplate) => void;
};

export function TemplateGroupSection({templates, onPress, onDelete }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  if (templates.length === 0) return null;

  return (
    <GroupedListSection standalone>
      <ListSectionHeader title="Templates" />
      <GroupedListCard>
        {templates.map((template, index) => (
          <GroupedListItem
            key={template.id}
            isFirst={index === 0}
            onPress={() => onPress(template)}
            accessibilityHint="Toque para editar o template"
          >
            <GroupedListRow
              showLeadingIcon={false}
              interactive
              title={template.name}
              titleStyle={!template.active ? styles.inactive : undefined}
              meta={formatTemplateMeta(template)}
              trailing={
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation?.();
                    onDelete(template);
                  }}
                  hitSlop={12}
                  accessibilityLabel="Excluir template"
                >
                  <MaterialIcons
                    name="delete-outline"
                    size={20}
                    color={colors.textSubtle}
                  />
                </Pressable>
              }
            />
          </GroupedListItem>
        ))}
      </GroupedListCard>
    </GroupedListSection>
  );
}

function formatTemplateMeta(template: RecurringBillTemplate): string {
  const parts = [
    template.billType === 'fixed' ? 'Fixa' : 'Variável',
    `dia ${template.dueDay}`,
  ];
  if (template.remindersEnabled) {
    parts.push(`lembrete ${template.reminderDaysBefore}d`);
  }
  return parts.join(' · ');
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  inactive: { opacity: 0.5 },
});
}


