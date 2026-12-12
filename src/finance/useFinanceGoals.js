import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { KEYS, loadList, saveList } from '../utils/storage';
import { adjustSaved, validateGoal } from './goalModel';

const FinanceContext = createContext();

function changeGoal(goals, id, update) {
  if (!goals.some((goal) => goal.id === id)) {
    throw new Error('This goal no longer exists.');
  }
  return goals.map((goal) => (goal.id === id ? update(goal) : goal));
}

export function FinanceGoalsProvider({ children }) {
  const [goals, setGoals] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const currentGoals = useRef(null);
  const writing = useRef(false);

  useEffect(() => {
    let active = true;
    loadList(KEYS.financeGoals)
      .then((stored) => {
        if (!active) return;
        if (!Array.isArray(stored)) throw new Error('Invalid savings goals.');
        currentGoals.current = stored;
        setGoals(stored);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  async function commit(update) {
    if (!currentGoals.current || writing.current) {
      throw new Error('MyFinance is busy. Try again in a moment.');
    }
    writing.current = true;
    try {
      const next = update(currentGoals.current);
      // A failed write must leave the visible balance and the last saved balance unchanged.
      try {
        await saveList(KEYS.financeGoals, next);
      } catch {
        throw new Error('Couldn’t save this change. Try again.');
      }
      currentGoals.current = next;
      setGoals(next);
    } finally {
      writing.current = false;
    }
  }

  function saveGoal(id, input) {
    const values = validateGoal(input);
    return commit((previous) => {
      if (id) return changeGoal(previous, id, (goal) => ({ ...goal, ...values }));
      return [
        { ...values, id: String(Date.now()) + '-' + Math.random().toString(36).slice(2), saved: 0 },
        ...previous,
      ];
    });
  }

  function removeGoal(id) {
    return commit((previous) => previous.filter((goal) => goal.id !== id));
  }

  function recordMoney(id, direction, amount) {
    return commit((previous) =>
      changeGoal(previous, id, (goal) => ({
        ...goal,
        saved: adjustSaved(goal.saved, direction, amount),
      })),
    );
  }

  function retryLoad() {
    setLoadError(false);
    setLoadAttempt((attempt) => attempt + 1);
  }

  return (
    <FinanceContext.Provider value={{ goals, loadError, retryLoad, saveGoal, recordMoney, removeGoal }}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinanceGoals() {
  return useContext(FinanceContext);
}
