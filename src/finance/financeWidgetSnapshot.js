/* global BigInt */
import { summarizeBudgetMonths } from './budgetModel';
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
  return Object.fromEntries(
    Array.from(summarizeBudgetMonths(entries), ([month, totals]) => {
      const { plannedBalance, actualBalance, received, spent } = totals;
      return [month, {
        projected: formatRupiah(plannedBalance),
        actual: formatRupiah(actualBalance),
        received: formatRupiah(received),
        paid: formatRupiah(spent),
      }];
    }),
  );
}
