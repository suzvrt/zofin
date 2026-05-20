import type { RecurrenceType, RecurringBillInstanceStatus } from '@/types/recurring-bills';
import { clampDay, formatCompetence, parseCompetence } from '@/utils/billing';

const MONTHS_AHEAD = 3;

function startOfDay(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** True when the due date for this competence is strictly before today. */
function isCompetenceDueDatePassed(
  competence: string,
  dueDay: number,
  recurrence: RecurrenceType,
  fromDate: Date
): boolean {
  const billRecurrence = recurrence === 'yearly' ? 'yearly' : 'monthly';
  const dueIso = getDueDateForBill(competence, dueDay, billRecurrence);
  return startOfDay(new Date(dueIso)) < startOfDay(fromDate);
}

/** First competence whose due date is today or still in the future. */
function getFirstValidCompetence(
  recurrence: RecurrenceType,
  dueDay: number,
  fromDate = new Date()
): { year: number; month: number } {
  let year = fromDate.getFullYear();
  let month = fromDate.getMonth() + 1;

  if (recurrence === 'yearly') {
    while (isCompetenceDueDatePassed(String(year), dueDay, 'yearly', fromDate)) {
      year += 1;
    }
    return { year, month: 1 };
  }

  while (isCompetenceDueDatePassed(formatCompetence(year, month), dueDay, recurrence, fromDate)) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return { year, month };
}

/** Due date ISO for a recurring bill instance. */
export function getDueDateForBill(
  competence: string,
  dueDay: number,
  recurrence: RecurrenceType
): string {
  if (recurrence === 'yearly') {
    const year = parseInt(competence, 10);
    const actualDay = clampDay(year, 1, dueDay);
    return new Date(year, 0, actualDay, 12, 0, 0).toISOString();
  }

  const { year, month } = parseCompetence(competence);
  const actualDay = clampDay(year, month, dueDay);
  return new Date(year, month - 1, actualDay, 12, 0, 0).toISOString();
}

/** Competences to ensure for a template (next 3 periods from first non-expired due date). */
export function getCompetencesToGenerate(
  recurrence: RecurrenceType,
  dueDay: number,
  fromDate = new Date()
): string[] {
  const { year: startYear, month: startMonth } = getFirstValidCompetence(
    recurrence,
    dueDay,
    fromDate
  );

  if (recurrence === 'yearly') {
    const competences: string[] = [];
    for (let i = 0; i < MONTHS_AHEAD; i++) {
      competences.push(String(startYear + i));
    }
    return competences;
  }

  if (recurrence === 'none') {
    return [formatCompetence(startYear, startMonth)];
  }

  const competences: string[] = [];
  let y = startYear;
  let m = startMonth;
  for (let i = 0; i < MONTHS_AHEAD; i++) {
    competences.push(formatCompetence(y, m));
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return competences;
}

export function resolveInstanceStatus(
  stored: RecurringBillInstanceStatus,
  dueDate: string
): RecurringBillInstanceStatus {
  if (stored === 'paid') return 'paid';
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  if (stored === 'pending' && due < today) return 'overdue';
  return stored;
}

export function formatBillCompetenceLabel(
  competence: string,
  recurrence: RecurrenceType
): string {
  if (recurrence === 'yearly') {
    return competence;
  }
  const { year, month } = parseCompetence(competence);
  const date = new Date(year, month - 1, 1);
  const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function getReminderTriggerDate(
  dueDateIso: string,
  daysBefore: number
): Date {
  const due = new Date(dueDateIso);
  due.setHours(9, 0, 0, 0);
  const trigger = new Date(due);
  trigger.setDate(trigger.getDate() - daysBefore);
  return trigger;
}
