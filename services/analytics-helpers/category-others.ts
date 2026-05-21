import { getCategoryMap } from '@/services/category-services';

export const OTHERS_LABEL = 'Outros';

/** ID da categoria sistema "Outros", se existir no banco. */
export function getOthersCategoryId(): number | null {
  const categoryMap = getCategoryMap();
  for (const [id, cat] of categoryMap) {
    if (cat.name.toLowerCase() === OTHERS_LABEL.toLowerCase()) return id;
  }
  return null;
}

/** Sem categoria → categoria sistema Outros (quando existir). */
export function resolveAnalyticsCategoryId(
  categoryId: number | null | undefined
): number | null {
  if (categoryId != null) return categoryId;
  return getOthersCategoryId();
}

export function isOthersCategory(item: {
  categoryId: number | null;
  name: string;
}): boolean {
  const othersId = getOthersCategoryId();
  return (
    item.name.toLowerCase() === OTHERS_LABEL.toLowerCase() ||
    item.categoryId == null ||
    (othersId != null && item.categoryId === othersId)
  );
}
