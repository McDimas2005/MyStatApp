import React from 'react';
import { act, create } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { adjustSaved, getGoalProgress, getShopeeLink, parseRupiah } from '../src/finance/goalModel';
import { FinanceGoalsProvider, useFinanceGoals } from '../src/finance/useFinanceGoals';
import { KEYS } from '../src/utils/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

test('accepts whole rupiah prices without interpreting decimal amounts as thousands', () => {
  expect(parseRupiah('Rp 1.250.000')).toBe(1250000);
  expect(parseRupiah('1,250,000')).toBe(1250000);
  expect(() => parseRupiah('12.50')).toThrow();
  expect(() => parseRupiah('1.250,000')).toThrow();
  expect(() => parseRupiah('-50000')).toThrow();
  expect(() => parseRupiah('1000000000000')).toThrow();
});

test('recognizes Shopee product and share links and rejects lookalike hosts', () => {
  expect(getShopeeLink('https://shopee.co.id/product/123/456?ref=share')).toEqual({
    url: 'https://shopee.co.id/product/123/456?ref=share',
    market: 'id',
  });
  expect(getShopeeLink(' https://id.shp.ee/abc123 ').market).toBe('id');
  expect(getShopeeLink('https://my.shp.ee/abc123').market).toBe('my');
  for (const invalid of [
    'http://shopee.co.id/product/123/456',
    'https://shopee.co.id.example.com/product/123/456',
    'https://shopee.co.id@example.com/product/123/456',
    'https://constructor/product/123/456',
    'https://shopee.co.id/',
  ]) {
    expect(() => getShopeeLink(invalid)).toThrow();
  }
});

test('tracks the exact saved amount and prevents taking more than the balance', () => {
  expect(adjustSaved(540000, 'take', 'Rp 40.000')).toBe(500000);
  expect(adjustSaved(500000, 'add', '50.000')).toBe(550000);
  expect(() => adjustSaved(500000, 'take', '500001')).toThrow(/up to Rp 500.000/);
  expect(getGoalProgress({ price: 500000, saved: 499999 })).toMatchObject({
    percent: 99,
    remaining: 1,
    reached: false,
  });
  expect(getGoalProgress({ price: 500000, saved: 550000 })).toEqual({
    fraction: 1,
    percent: 100,
    remaining: 0,
    reached: true,
  });
});

test('keeps savings across reloads and leaves the last balance intact when a write fails', async () => {
  await AsyncStorage.clear();
  let state;
  function Probe() {
    state = useFinanceGoals();
    return null;
  }

  let renderer;
  async function mount() {
    await act(async () => {
      renderer = create(<FinanceGoalsProvider><Probe /></FinanceGoalsProvider>);
    });
  }

  await mount();
  const input = {
    name: 'Running shoes',
    price: '500.000',
    url: 'https://shopee.co.id/product/123/456',
  };
  await act(async () => state.saveGoal(null, input));
  const { id } = state.goals[0];
  await act(async () => state.recordMoney(id, 'add', '250000'));

  AsyncStorage.setItem.mockRejectedValueOnce(new Error('Storage unavailable'));
  await expect(state.recordMoney(id, 'take', '50000')).rejects.toThrow(/save this change/);
  expect(state.goals[0].saved).toBe(250000);
  await act(async () => state.saveGoal(id, { ...input, price: '480000' }));

  await act(async () => renderer.unmount());
  await mount();
  expect(state.goals).toEqual([{ ...input, id, price: 480000, saved: 250000 }]);

  await act(async () => state.removeGoal(id));
  expect(state.goals).toEqual([]);
  expect(await AsyncStorage.getItem(KEYS.financeGoals)).toBe('[]');
  await act(async () => renderer.unmount());
});
