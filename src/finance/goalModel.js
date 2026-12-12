const MAX_RUPIAH = 999_999_999_999;

const SHOPEE_MARKETS = new Map([
  ['shopee.co.id', 'id'],
  ['shopee.com.my', 'my'],
  ['shopee.sg', 'sg'],
  ['shopee.ph', 'ph'],
  ['shopee.co.th', 'th'],
  ['shopee.vn', 'vn'],
  ['shopee.tw', 'tw'],
  ['shopee.com.br', 'br'],
  ['shopee.com.mx', 'mx'],
]);
const MARKET_CODES = new Set(SHOPEE_MARKETS.values());

export function getShopeeLink(value) {
  const text = value.trim();
  const match = /^https:\/\/([a-z0-9.-]+)(\/[^/?#\s\\][^\s\\]*)$/i.exec(text);
  const hasControlCharacter = Array.from(text).some((character) => character < ' ' || character === '\u007f');
  if (!match || hasControlCharacter) {
    throw new Error('Paste a Shopee product or share link that starts with https://.');
  }

  const host = match[1].toLowerCase();
  const marketHost = host.replace(/^(www|m|s)\./, '');
  const shortMarket = /^([a-z]{2})\.shp\.ee$/.exec(host)?.[1];
  const market =
    SHOPEE_MARKETS.get(marketHost) ||
    (MARKET_CODES.has(shortMarket) ? shortMarket : null) ||
    (host === 'shope.ee' || host === 'shp.ee' ? 'id' : null);

  if (!market) {
    throw new Error('Paste a link shared from Shopee.');
  }

  return { url: 'https://' + host + match[2], market };
}

export function parseRupiah(value) {
  const text = value.trim().replace(/^rp\s*/i, '');
  // Both plain digits and pasted prices with thousand separators are accepted.
  const grouped = /^\d{1,3}([., ])\d{3}(?:\1\d{3})*$/;
  if (!/^\d+$/.test(text) && !grouped.test(text)) {
    throw new Error('Enter a positive whole rupiah amount.');
  }

  const amount = Number(text.replace(/[., ]/g, ''));
  if (amount === 0) {
    throw new Error('Enter a positive whole rupiah amount.');
  }
  if (amount > MAX_RUPIAH) {
    throw new Error('Enter an amount up to ' + formatRupiah(MAX_RUPIAH) + '.');
  }

  return amount;
}

export function formatRupiah(amount) {
  return 'Rp ' + String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function validateGoal({ name, price, url }) {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error('Enter what you’re saving for.');
  }

  return { name: trimmedName, price: parseRupiah(price), url: getShopeeLink(url).url };
}

export function adjustSaved(saved, direction, input) {
  const amount = parseRupiah(input);
  const next = direction === 'take' ? saved - amount : saved + amount;
  if (next < 0) {
    throw new Error('You can take up to ' + formatRupiah(saved) + ' from this goal.');
  }
  if (next > MAX_RUPIAH) {
    throw new Error('Saved money can’t exceed ' + formatRupiah(MAX_RUPIAH) + ' in one goal.');
  }
  return next;
}

export function getGoalProgress({ price, saved }) {
  const covered = Math.min(price, saved);
  return {
    fraction: covered / price,
    percent: Math.floor((covered * 100) / price),
    remaining: price - covered,
    reached: covered === price,
  };
}
