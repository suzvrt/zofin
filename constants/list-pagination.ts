import type { PeriodPresetId } from '@/types/analytics';

/** Tamanho inicial e incremento padrão para listas paginadas no app. */
export const LIST_PAGE_INITIAL = 25;
export const LIST_PAGE_MORE = 25;

/** Histórico: período padrão ao abrir (modelo banco — ampliar via filtro). */
export const TRANSACTION_LIST_DEFAULT_PERIOD: PeriodPresetId = 'last_7_days';

/** Limite de segurança SQL para listas de transações filtradas por período. */
export const TRANSACTION_LIST_HARD_CAP = 500;

/** Fluxo projetado: métricas no topo, listas menores no primeiro paint. */
export const CASHFLOW_OCCURRENCE_INITIAL = 20;
export const CASHFLOW_TIMELINE_INITIAL = 30;
export const CASHFLOW_LIST_MORE = 20;
