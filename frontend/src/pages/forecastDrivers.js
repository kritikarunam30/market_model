import { MARKETS } from './markets';

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const days = (count) => `${count} day${Number(count) === 1 ? '' : 's'}`;

const RISK_NAMES = {
  risk_index: "Today's risk score",
  india_domestic_score: "Stress in India's own market",
  india_vol_score: "Stress in India's own market",
  global_market_score: 'Stress in world markets',
  fx_vol_score: 'Stress in world markets',
  global_vix_score: 'Level of the VIX',
  vix_score: 'Level of the VIX',
  india_drawdown_score: 'Indian shares: fall from peak',
  drawdown_score: 'Indian shares: fall from peak',
  india_global_corr_score: "India's link with the world",
  corr_score: "India's link with the world",
  india_ret: 'Indian shares: latest move',
  us_ret: 'US shares: latest move',
  fx_ret: 'Rupee: latest move',
  global_vix_ret: 'VIX: latest move',
};

// Model inputs that belong to one market, such as japan_equity_vol_rolling_20.
const MARKET_PATTERNS = [
  [/^equity_return$/, (market) => `${market.shares}: latest move`],
  [/^equity_vol_rolling_(\d+)$/, (market, count) => `${market.shares}: size of swings over ${days(count)}`],
  [/^drawdown$/, (market) => `${market.shares}: fall from peak`],
  [/^vix_change$/, (market) => (market.name === 'US' ? 'VIX: latest move' : `${market.name} volatility index: latest move`)],
  [/^fx_return$/, (market) => `${capitalise(market.currency)}: latest move`],
  [/^bond_change$/, (market) => `${market.name} bond yields: latest move`],
  [/^commodity_return$/, (market) => `${capitalise(market.commodity)}: latest move`],
  [/^india_corr_(\d+)$/, (market, count) => `${market.shares}: link with India over ${days(count)}`],
  [/^india_equity$/, (market) => `${market.shares}: latest move`],
  [/^india_stress_corr_(\d+)$/, (market, count) => `${market.name} stress: link with India over ${days(count)}`],
  [/^macro_score$/, (market) => `${market.name} stress score`],
];

const nameWithoutLag = (feature) => {
  if (RISK_NAMES[feature]) return RISK_NAMES[feature];
  const average = feature.match(/^risk_ma_(\d+)$/);
  if (average) return `Average risk score over ${days(average[1])}`;

  const code = Object.keys(MARKETS).find((market) => feature.startsWith(`${market}_`));
  if (!code) return null;
  const rest = feature.slice(code.length + 1);
  for (const [pattern, describe] of MARKET_PATTERNS) {
    const match = rest.match(pattern);
    if (match) return describe(MARKETS[code], match[1]);
  }
  return null;
};

// Turns a model input name into words, for example us_ret_lag_1 into
// "US shares: move the day before".
export const describeFeature = (feature) => {
  const scoreLag = feature.match(/^risk_lag_(\d+)$/);
  if (scoreLag) return `Risk score ${days(scoreLag[1])} earlier`;

  const lagged = feature.match(/^(.*)_lag_1$/);
  const name = nameWithoutLag(lagged ? lagged[1] : feature);
  if (!name) return feature.replace(/_/g, ' ');
  if (!lagged) return name;
  return name.endsWith('latest move') ? name.replace('latest move', 'move the day before') : `${name}, a day earlier`;
};

const TOP_COUNT = 5;

// The inputs that moved the forecast most, in risk points, plus everything else together,
// so the list always adds up to the predicted change.
export const driverBars = (forecast) => {
  // The model sees a few inputs under two names, so add those together.
  const totals = {};
  for (const [feature, value] of Object.entries(forecast?.shap_values ?? {})) {
    const name = describeFeature(feature);
    totals[name] = (totals[name] ?? 0) + value;
  }

  const top = Object.entries(totals)
    .filter(([, value]) => value !== 0)
    .sort(([, a], [, b]) => Math.abs(b) - Math.abs(a))
    .slice(0, TOP_COUNT)
    .map(([name, value]) => ({ key: name, name, value }));
  if (!top.length) return [];

  const rest = forecast.predicted_change - top.reduce((sum, item) => sum + item.value, 0);
  return [...top, { key: 'rest', name: 'Everything else', value: rest }];
};
