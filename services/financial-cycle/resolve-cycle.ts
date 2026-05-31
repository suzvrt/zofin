import { resolveSalaryCycle } from '@/services/salary-cycle/resolve-cycle';
import { resolveCalendarCycle } from '@/services/financial-cycle/resolve-calendar-cycle';
import { resolveCustomCycle } from '@/services/financial-cycle/resolve-custom-cycle';
import type { FinancialCycleBounds, FinancialCycleSettings } from '@/types/financial-cycle';

export function resolveFinancialCycle(
  settings: FinancialCycleSettings,
  reference = new Date()
): FinancialCycleBounds | null {
  switch (settings.cycleType) {
    case 'calendar':
      return resolveCalendarCycle(reference);
    case 'custom': {
      if (!settings.customCycleStart || !settings.customCycleEnd) return null;
      return resolveCustomCycle(
        settings.customCycleStart,
        settings.customCycleEnd,
        reference
      );
    }
    case 'salary':
    default: {
      if (settings.payDay == null) return null;
      const salary = resolveSalaryCycle(settings.payDay, reference);
      return {
        cycleStart: salary.cycleStart,
        cycleEnd: salary.cycleEnd,
        nextCycleDate: salary.nextPayDate,
        daysRemaining: salary.daysRemaining,
        cycleType: 'salary',
      };
    }
  }
}

export function getCycleTypeLabel(type: FinancialCycleSettings['cycleType']): string {
  switch (type) {
    case 'calendar':
      return 'Mês calendário';
    case 'custom':
      return 'Ciclo personalizado';
    case 'salary':
    default:
      return 'Ciclo salarial';
  }
}
