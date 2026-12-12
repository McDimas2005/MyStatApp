import { Linking, NativeModules } from 'react-native';
import { openShopeeLink } from '../src/finance/shopee';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: { MyFinanceLinks: { openShopeeUrl: jest.fn() } },
  Linking: { openURL: jest.fn() },
}));

test('opens the target in the regional Shopee Android app and uses HTTPS if unavailable', async () => {
  const url = 'https://id.shp.ee/abc123';
  const nativeOpen = NativeModules.MyFinanceLinks.openShopeeUrl;
  nativeOpen.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

  await openShopeeLink(url);
  expect(nativeOpen).toHaveBeenCalledWith(url, 'id');
  expect(Linking.openURL).not.toHaveBeenCalled();

  await openShopeeLink(url);
  expect(Linking.openURL).toHaveBeenCalledWith(url);
});
