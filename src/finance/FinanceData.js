import React, { useEffect } from 'react';
import { NativeModules, Platform } from 'react-native';
import { savingsSnapshot, budgetSnapshot } from './financeWidgetSnapshot';
import { FinanceGoalsProvider, useFinanceGoals } from './useFinanceGoals';
import { BudgetPlanProvider, useSharedBudgetPlan } from './useBudgetPlan';

function useWidgetSnapshot(kind, records, toSnapshot) {
  useEffect(() => {
    const module = NativeModules.MyFinanceWidgets;
    if (Platform.OS !== 'android' || !module?.syncFinanceWidget || !records) return;
    module.syncFinanceWidget(kind, JSON.stringify(toSnapshot(records))).catch((error) => {
      console.warn('Could not update MyFinance widget', error);
    });
  }, [kind, records, toSnapshot]);
}

function FinanceWidgetSync() {
  const { goals } = useFinanceGoals();
  const { entries } = useSharedBudgetPlan();
  useWidgetSnapshot('savings', goals, savingsSnapshot);
  useWidgetSnapshot('budget', entries, budgetSnapshot);
  return null;
}

export default function FinanceData({ children }) {
  return (
    <FinanceGoalsProvider>
      <BudgetPlanProvider>
        <FinanceWidgetSync />
        {children}
      </BudgetPlanProvider>
    </FinanceGoalsProvider>
  );
}
