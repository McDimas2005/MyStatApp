import { summarizeBudget } from './budgetModel';

export const defaultBudgetCategories = [
  { id: 'income-salary', kind: 'income', name: 'Salary' },
  { id: 'income-business', kind: 'income', name: 'Business' },
  { id: 'income-other', kind: 'income', name: 'Other income' },
  { id: 'expense-bills', kind: 'expense', name: 'Bills' },
  { id: 'expense-daily', kind: 'expense', name: 'Daily needs' },
  { id: 'expense-shopping', kind: 'expense', name: 'Shopping' },
];

export function isBudgetKind(kind) {
  return kind === 'income' || kind === 'expense';
}

export function findBudgetCategory(categories, entry) {
  return categories.find(({ id, kind }) => id === entry.categoryId && kind === entry.kind);
}

export function budgetCategoryTotals(entries, categories, kind) {
  const groups = new Map();

  for (const entry of entries) {
    if (entry.kind !== kind) continue;
    const category = findBudgetCategory(categories, entry);
    const id = category?.id ?? null;
    if (!groups.has(id)) {
      groups.set(id, { id, name: category?.name ?? 'Uncategorized', entries: [] });
    }
    groups.get(id).entries.push(entry);
  }

  return Array.from(groups.values(), ({ id, name, entries: group }) => {
    const totals = summarizeBudget(group);
    return {
      id,
      name,
      planned: kind === 'income' ? totals.income : totals.expenses,
      actual: kind === 'income' ? totals.received : totals.spent,
    };
  }).sort((left, right) => left.id === null ? 1 : right.id === null ? -1 : left.name.localeCompare(right.name));
}
