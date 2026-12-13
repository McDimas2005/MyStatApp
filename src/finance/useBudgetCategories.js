import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KEYS, saveList } from '../utils/storage';
import { defaultBudgetCategories, isBudgetKind } from './budgetCategories';

let pendingWrite = Promise.resolve();

async function readCategories() {
  const raw = await AsyncStorage.getItem(KEYS.budgetCategories);
  if (raw === null) return defaultBudgetCategories;

  const categories = JSON.parse(raw);
  if (!Array.isArray(categories) || categories.some((category) => (
    !category ||
    typeof category.id !== 'string' || !category.id ||
    !isBudgetKind(category.kind) ||
    typeof category.name !== 'string' || !category.name.trim()
  ))) {
    throw new Error('Invalid budget categories.');
  }

  return categories;
}

function writeCategories(update) {
  const operation = pendingWrite.then(async () => {
    const previous = await readCategories().catch(() => {
      throw new Error('Couldn’t read your categories. Try again.');
    });
    const next = update(previous);
    await saveList(KEYS.budgetCategories, next).catch(() => {
      throw new Error('Couldn’t save your category change. Try again.');
    });
    return next;
  });

  pendingWrite = operation.catch(() => {});
  return operation;
}

export default function useBudgetCategories() {
  const [categories, setCategories] = useState(null);
  const [categoryLoadError, setCategoryLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    pendingWrite.then(readCategories)
      .then((stored) => { if (active) setCategories(stored); })
      .catch(() => { if (active) setCategoryLoadError(true); });
    return () => { active = false; };
  }, [loadAttempt]);

  async function saveCategory({ id, kind, name }) {
    const trimmed = name.trim();
    if (!isBudgetKind(kind) || !trimmed || trimmed.length > 40) {
      throw new Error('Enter a category name up to 40 characters.');
    }
    await writeCategories((previous) => {
      if (previous.some((category) =>
        category.id !== id && category.kind === kind && category.name.toLowerCase() === trimmed.toLowerCase(),
      )) {
        throw new Error('A category with this name already exists.');
      }
      if (id) {
        if (!previous.some((category) => category.id === id && category.kind === kind)) {
          throw new Error('This category no longer exists.');
        }
        return previous.map((category) => category.id === id ? { ...category, name: trimmed } : category);
      }
      return [...previous, { id: String(Date.now()) + '-' + Math.random().toString(36).slice(2), kind, name: trimmed }];
    }).then(setCategories);
  }

  async function removeCategory(id) {
    await writeCategories((previous) => previous.filter((category) => category.id !== id)).then(setCategories);
  }

  function retryCategories() {
    setCategoryLoadError(false);
    setLoadAttempt((attempt) => attempt + 1);
  }

  return { categories, categoryLoadError, retryCategories, saveCategory, removeCategory };
}
