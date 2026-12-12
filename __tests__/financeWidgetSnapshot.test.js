import { budgetSnapshot, savingsSnapshot } from '../src/finance/financeWidgetSnapshot';

test('savings widget reports total savings and only counts funded goals as ready', () => {
  expect(savingsSnapshot([{ price: 500000, saved: 550000 }, { price: 250000, saved: 20000 }]))
    .toEqual({ saved: 'Rp 570.000', goals: 2, ready: 1 });
});

test('budget widget data stays isolated by month and keeps planned and actual totals separate', () => {
  const entries = [
    { month: '2026-12', kind: 'income', amount: 1000000, settled: false },
    { month: '2026-12', kind: 'expense', amount: 250000, settled: true },
    { month: '2027-01', kind: 'income', amount: 500000, settled: true },
  ];
  expect(JSON.parse(JSON.stringify(budgetSnapshot(entries)))).toEqual({
    '2026-12': { projected: 'Rp 750.000', actual: 'Rp -250.000', received: 'Rp 0', paid: 'Rp 250.000' },
    '2027-01': { projected: 'Rp 500.000', actual: 'Rp 500.000', received: 'Rp 500.000', paid: 'Rp 0' },
  });
});
