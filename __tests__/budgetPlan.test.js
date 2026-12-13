import React from 'react';
import { act, create } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  currentBudgetMonth,
  formatBudgetMonth,
  shiftBudgetMonth,
  summarizeBudget,
  summarizeBudgetMonths,
  validateBudgetEntry,
} from '../src/finance/budgetModel';
import useBudgetPlan from '../src/finance/useBudgetPlan';
import { KEYS } from '../src/utils/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const income = { month: '2026-12', kind: 'income', name: ' Salary ', amount: '5.000.000', settled: false };
const expense = { month: '2027-01', kind: 'expense', name: 'Groceries', amount: '600000', settled: true };

test('selects the local month and navigates across years', () => {
  expect(currentBudgetMonth(new Date(2026, 11, 31, 23, 55))).toBe('2026-12');
  expect(shiftBudgetMonth('2026-12', 1)).toBe('2027-01');
  expect(shiftBudgetMonth('2027-01', -1)).toBe('2026-12');
  expect(formatBudgetMonth('2027-01')).toBe('January 2027');
});

test('calculates planned and actual balances separately, including overspending', () => {
  expect(summarizeBudget([
    { kind: 'income', amount: 1000, settled: true },
    { kind: 'income', amount: 2500, settled: false },
    { kind: 'expense', amount: 1250, settled: true },
    { kind: 'expense', amount: 3000, settled: false },
  ])).toEqual({
    income: 3500n,
    expenses: 4250n,
    received: 1000n,
    spent: 1250n,
    plannedBalance: -750n,
    actualBalance: -250n,
  });
  expect(() => validateBudgetEntry({ ...income, amount: '-1' })).toThrow(/whole rupiah/);
  expect(() => validateBudgetEntry({ ...income, month: '2026-13' })).toThrow(/valid month/);
});

test('carries actual balances through skipped months and across years', () => {
  const entries = [
    { month: '2027-02', kind: 'income', amount: 1000, settled: false },
    { month: '2026-12', kind: 'income', amount: 1500, settled: true },
    { month: '2026-12', kind: 'expense', amount: 2000, settled: true },
    { month: '2026-12', kind: 'income', amount: 9000, settled: false },
    { month: '2027-02', kind: 'expense', amount: 300, settled: true },
  ];
  const totals = summarizeBudgetMonths(entries, ['2027-01', '2027-03']);
  expect(totals.get('2026-12')).toMatchObject({ openingBalance: 0n, actualBalance: -500n });
  expect(totals.get('2027-01')).toMatchObject({ openingBalance: -500n, plannedBalance: -500n, actualBalance: -500n });
  expect(totals.get('2027-02')).toMatchObject({
    openingBalance: -500n, plannedBalance: 200n, actualBalance: -800n, spent: 300n, received: 0n,
  });
  expect(totals.get('2027-03')).toMatchObject({ openingBalance: -800n, actualBalance: -800n });

  const revised = entries.map((entry) => entry.amount === 9000 ? { ...entry, settled: true } : entry);
  expect(summarizeBudgetMonths(revised, ['2027-03']).get('2027-03').openingBalance).toBe(8200n);
});

describe('budget persistence', () => {
  let current;
  let renderer;

  function Probe() {
    current = useBudgetPlan();
    return null;
  }

  async function mount() {
    await act(async () => {
      renderer = create(<Probe />);
    });
  }

  async function unmount() {
    await act(async () => renderer.unmount());
    renderer = null;
  }

  beforeEach(async () => {
    await AsyncStorage.clear();
    current = null;
    renderer = null;
  });

  afterEach(async () => {
    if (renderer) await unmount();
  });

  it('serializes concurrent saves and preserves both months, settlement and independent goal data', async () => {
    const goals = '[{"name":"Headphones","saved":150000}]';
    await AsyncStorage.setItem(KEYS.financeGoals, goals);
    await mount();

    await act(() => Promise.all([
      current.saveEntry(null, income),
      current.saveEntry(null, expense),
    ]));
    expect(current.entries).toHaveLength(2);
    const salary = current.entries.find((entry) => entry.kind === 'income');
    const groceries = current.entries.find((entry) => entry.kind === 'expense');
    expect(salary).toMatchObject({ name: 'Salary', amount: 5000000, month: '2026-12', settled: false });
    expect(groceries).toMatchObject({ month: '2027-01', settled: true });

    await act(() => current.toggleSettled(salary.id));
    await act(() => current.saveEntry(salary.id, { ...income, amount: '4.000.000', settled: true }));
    await unmount();
    await mount();

    expect(current.entries.find((entry) => entry.id === salary.id)).toMatchObject({ amount: 4000000, settled: true });
    await act(() => current.removeEntry(salary.id));
    expect(current.entries).toEqual([groceries]);
    expect(await AsyncStorage.getItem(KEYS.financeGoals)).toBe(goals);
  });

  it('adds and clears a category on an existing entry without changing its settlement', async () => {
    await AsyncStorage.setItem(KEYS.budgetEntries, JSON.stringify([
      { ...validateBudgetEntry({ ...income, settled: true }), id: 'existing' },
    ]));
    await mount();
    expect(current.entries[0].categoryId).toBeUndefined();
    await act(() => current.saveEntry('existing', { ...income, settled: true, categoryId: 'income-salary' }));
    expect(current.entries[0]).toMatchObject({ categoryId: 'income-salary', settled: true });
    await act(() => current.saveEntry('existing', { ...income, settled: true, categoryId: null }));
    expect(current.entries[0]).toMatchObject({ categoryId: null, amount: 5000000, settled: true });
  });

  it('keeps the last saved value when a write fails and recovers for the next write', async () => {
    await mount();
    await act(() => current.saveEntry(null, income));
    const entry = current.entries[0];

    AsyncStorage.setItem.mockRejectedValueOnce(new Error('Storage unavailable'));
    await expect(current.toggleSettled(entry.id)).rejects.toThrow(/save your budget change/);
    expect(current.entries).toEqual([entry]);
    expect(JSON.parse(await AsyncStorage.getItem(KEYS.budgetEntries))).toEqual([entry]);

    await act(() => current.toggleSettled(entry.id));
    expect(current.entries[0].settled).toBe(true);
  });

  it('reports unreadable storage without clearing the budget key', async () => {
    await AsyncStorage.setItem(KEYS.budgetEntries, '{corrupt');
    await mount();
    expect(current.entries).toBeNull();
    expect(current.loadError).toBe(true);
    await expect(current.saveEntry(null, income)).rejects.toThrow(/read your budget/);
    expect(await AsyncStorage.getItem(KEYS.budgetEntries)).toBe('{corrupt');
  });
});
