/* global BigInt */
import { summarizeBudget } from './budgetModel';
import { formatRupiah } from './goalModel';

export function savingsSnapshot(goals) {
  const saved = goals.reduce((total, goal) => total + BigInt(goal.saved), 0n);
  return {
    saved: formatRupiah(saved),
    goals: goals.length,
    ready: goals.filter((goal) => goal.saved >= goal.price).length,
  };
}

export function budgetSnapshot(entries) {
  const byMonth = new Map();
  for (const entry of entries) {
    if (!byMonth.has(entry.month)) byMonth.set(entry.month, []);
    byMonth.get(entry.month).push(entry);
  }
  return Object.fromEntries(
    Array.from(byMonth, ([month, rows]) => {
      const { plannedBalance, actualBalance, received, spent } = summarizeBudget(rows);
      return [month, {
        projected: formatRupiah(plannedBalance),
        actual: formatRupiah(actualBalance),
        received: formatRupiah(received),
        paid: formatRupiah(spent),
      }];
    }),
  );
}
