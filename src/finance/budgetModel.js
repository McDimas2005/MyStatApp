/* global BigInt */
import { parseRupiah } from './goalModel';

const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function isBudgetMonth(value) {
  return typeof value === 'string' && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function monthKey(year, month) {
  return String(year).padStart(4, '0') + '-' + String(month).padStart(2, '0');
}

export function currentBudgetMonth(date = new Date()) {
  return monthKey(date.getFullYear(), date.getMonth() + 1);
}

export function shiftBudgetMonth(month, delta) {
  const [year, number] = month.split('-').map(Number);
  const index = year * 12 + number - 1 + delta;
  const nextYear = Math.floor(index / 12);
  return nextYear < 1 || nextYear > 9999 ? month : monthKey(nextYear, (index % 12) + 1);
}

export function formatBudgetMonth(month) {
  const [year, number] = month.split('-');
  return MONTH_LABELS[Number(number) - 1] + ' ' + year;
}

export function validateBudgetEntry({ month, kind, name, amount, settled = false, categoryId }) {
  if (!isBudgetMonth(month)) {
    throw new Error('Choose a valid month.');
  }
  if (kind !== 'income' && kind !== 'expense') {
    throw new Error('Choose income or spending.');
  }

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName || trimmedName.length > 100) {
    throw new Error('Enter a name up to 100 characters.');
  }

  return {
    month, kind, name: trimmedName, amount: parseRupiah(amount), settled: settled === true,
    ...(categoryId === undefined ? {} : { categoryId: typeof categoryId === 'string' && categoryId ? categoryId : null }),
  };
}

export function summarizeBudget(entries) {
  let income = 0n;
  let expenses = 0n;
  let received = 0n;
  let spent = 0n;

  for (const entry of entries) {
    const amount = BigInt(entry.amount);
    if (entry.kind === 'income') {
      income += amount;
      if (entry.settled) received += amount;
    } else {
      expenses += amount;
      if (entry.settled) spent += amount;
    }
  }

  return { income, expenses, received, spent, plannedBalance: income - expenses, actualBalance: received - spent };
}

export function summarizeBudgetMonths(entries, additionalMonths = []) {
  const byMonth = new Map(additionalMonths.map((month) => [month, []]));
  for (const entry of entries) {
    if (!byMonth.has(entry.month)) byMonth.set(entry.month, []);
    byMonth.get(entry.month).push(entry);
  }

  let openingBalance = 0n;
  const totals = new Map();
  for (const month of Array.from(byMonth.keys()).sort()) {
    const summary = summarizeBudget(byMonth.get(month));
    const actualBalance = openingBalance + summary.actualBalance;
    totals.set(month, {
      ...summary,
      openingBalance,
      plannedBalance: openingBalance + summary.plannedBalance,
      actualBalance,
    });
    openingBalance = actualBalance;
  }
  return totals;
}
