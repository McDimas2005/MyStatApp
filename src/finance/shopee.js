import { Linking, NativeModules, Platform } from 'react-native';
import { getShopeeLink } from './goalModel';

export async function openShopeeLink(value) {
  const { url, market } = getShopeeLink(value);

  if (
    Platform.OS === 'android' &&
    (await NativeModules.MyFinanceLinks?.openShopeeUrl(url, market))
  ) {
    return;
  }

  // The original link still opens the product if the Shopee app isn't available.
  await Linking.openURL(url);
}
