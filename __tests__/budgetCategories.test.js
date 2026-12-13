import React from 'react';
import { act, create } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { budgetCategoryTotals, defaultBudgetCategories } from '../src/finance/budgetCategories';
import useBudgetCategories from '../src/finance/useBudgetCategories';
import { KEYS } from '../src/utils/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

test('breaks out planned and actual amounts by category and includes older and deleted category entries', () => {
  const entries = [
    { kind: 'income', categoryId: 'income-salary', amount: 500, settled: true },
    { kind: 'income', categoryId: 'income-salary', amount: 300, settled: false },
    { kind: 'income', categoryId: 'income-deleted', amount: 50, settled: true },
    { kind: 'income', amount: 100, settled: false },
    { kind: 'expense', categoryId: 'income-salary', amount: 20, settled: true },
  ];
  expect(budgetCategoryTotals(entries, defaultBudgetCategories, 'income')).toEqual([
    { id: 'income-salary', name: 'Salary', planned: 800n, actual: 500n },
    { id: null, name: 'Uncategorized', planned: 150n, actual: 50n },
  ]);
  expect(budgetCategoryTotals(entries, defaultBudgetCategories, 'expense')).toEqual([
    { id: null, name: 'Uncategorized', planned: 20n, actual: 20n },
  ]);
});

test('loads defaults and persists category changes independently from budget entries', async () => {
  let current;
  let renderer;
  function Probe() {
    current = useBudgetCategories();
    return null;
  }

  const savedEntries = JSON.stringify([{ id: 'legacy', categoryId: 'income-salary' }]);
  await AsyncStorage.clear();
  await AsyncStorage.setItem(KEYS.budgetEntries, savedEntries);
  await act(async () => { renderer = create(<Probe />); });
  try {
    expect(current.categories.filter(({ kind }) => kind === 'income')).toHaveLength(3);
    expect(current.categories.filter(({ kind }) => kind === 'expense')).toHaveLength(3);
    await act(() => Promise.all([
      current.saveCategory({ kind: 'income', name: '  Allowance ' }),
      current.saveCategory({ kind: 'expense', name: 'Allowance' }),
    ]));
    expect(current.categories.filter(({ name }) => name === 'Allowance')).toHaveLength(2);
    await expect(current.saveCategory({ kind: 'income', name: 'allowance' })).rejects.toThrow(/already exists/);
    await act(() => current.saveCategory({ id: 'income-salary', kind: 'income', name: 'Paycheck' }));
    expect(current.categories.find(({ id }) => id === 'income-salary').name).toBe('Paycheck');
    await act(() => Promise.all(current.categories.map(({ id }) => current.removeCategory(id))));
    expect(current.categories).toEqual([]);
    expect(await AsyncStorage.getItem(KEYS.budgetEntries)).toBe(savedEntries);

    await act(async () => renderer.unmount());
    await act(async () => { renderer = create(<Probe />); });
    expect(current.categories).toEqual([]);
  } finally {
    await act(async () => renderer.unmount());
  }
});
