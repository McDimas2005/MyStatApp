import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KEYS, saveList } from '../utils/storage';
import { isBudgetMonth, validateBudgetEntry } from './budgetModel';
import useBudgetCategories from './useBudgetCategories';

let pendingWrite = Promise.resolve();

async function readEntries() {
  const raw = await AsyncStorage.getItem(KEYS.budgetEntries);
  if (raw === null) return [];

  // Preserve unreadable budget data so a load error cannot wipe it.
  const entries = JSON.parse(raw);
  if (!Array.isArray(entries) || entries.some((entry) => (
    !entry ||
    typeof entry.id !== 'string' || entry.id.length === 0 ||
    !isBudgetMonth(entry.month) ||
    (entry.kind !== 'income' && entry.kind !== 'expense') ||
    typeof entry.name !== 'string' || !entry.name.trim() ||
    !Number.isSafeInteger(entry.amount) || entry.amount <= 0 ||
    typeof entry.settled !== 'boolean'
  ))) {
    throw new Error('Invalid budget data.');
  }

  return entries;
}

function writeEntries(update) {
  // Each change starts from the latest persisted data, even if the screen remounted.
  const operation = pendingWrite.then(async () => {
    let previous;
    try {
      previous = await readEntries();
    } catch {
      throw new Error('Couldn’t read your budget. Try again.');
    }

    const next = update(previous);
    try {
      await saveList(KEYS.budgetEntries, next);
    } catch {
      throw new Error('Couldn’t save your budget change. Try again.');
    }

    return next;
  });
  pendingWrite = operation.catch(() => {});
  return operation;
}

function changeEntry(entries, id, update) {
  const index = entries.findIndex((entry) => entry.id === id);
  if (index === -1) throw new Error('This entry no longer exists.');

  const next = entries.slice();
  next[index] = update(entries[index]);
  return next;
}

export default function useBudgetPlan() {
  const [entries, setEntries] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    pendingWrite.then(readEntries)
      .then((stored) => {
        if (active) setEntries(stored);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  async function commit(update) {
    const next = await writeEntries(update);
    setEntries(next);
  }

  async function saveEntry(id, input) {
    const values = validateBudgetEntry(input);
    await commit((previous) => {
      if (id) return changeEntry(previous, id, (entry) => ({ ...entry, ...values }));
      return [{ ...values, id: String(Date.now()) + '-' + Math.random().toString(36).slice(2) }, ...previous];
    });
  }

  function toggleSettled(id) {
    return commit((previous) =>
      changeEntry(previous, id, (entry) => ({ ...entry, settled: !entry.settled })),
    );
  }

  function removeEntry(id) {
    return commit((previous) => previous.filter((entry) => entry.id !== id));
  }

  function retryLoad() {
    setLoadError(false);
    setLoadAttempt((attempt) => attempt + 1);
  }

  return { entries, loadError, retryLoad, saveEntry, toggleSettled, removeEntry };
}

const BudgetContext = createContext();

export function BudgetPlanProvider({ children }) {
  const budget = useBudgetPlan();
  const categoryActions = useBudgetCategories();
  return <BudgetContext.Provider value={{ ...budget, ...categoryActions }}>{children}</BudgetContext.Provider>;
}

export function useSharedBudgetPlan() {
  return useContext(BudgetContext);
}
