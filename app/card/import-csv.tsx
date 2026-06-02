import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

/** Mantém deep link legado; fluxo unificado em import-statement. */
export default function CardImportCsvScreen() {
  const { cardId, bank } = useLocalSearchParams<{
    cardId: string;
    bank?: string;
  }>();

  return (
    <Redirect
      href={{
        pathname: '/card/import-statement',
        params: {
          cardId: String(cardId ?? ''),
          bank: bank ?? 'xp',
          format: 'csv',
        },
      }}
    />
  );
}
