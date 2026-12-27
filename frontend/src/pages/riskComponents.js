import { MARKETS } from './markets';

// The five parts of the risk score, named and explained for readers. Keys match the API.
export const RISK_COMPONENTS = [
  {
    key: 'global_market',
    name: 'World markets',
    note: 'Average stress in the US, UK, Japan, Germany, Hong Kong and China.',
  },
  {
    key: 'india_domestic',
    name: "India's own market",
    note: "Swings in Indian shares, the rupee and gold, and the level of India's volatility index.",
  },
  {
    key: 'india_drawdown',
    name: 'Fall from peak',
    note: 'How far Indian shares are below their record high.',
  },
  {
    key: 'india_global_correlation',
    name: 'Moving with the world',
    note: 'How closely Indian shares have tracked other markets over the last 20 trading days, in either direction.',
  },
  {
    key: 'global_vix',
    name: 'VIX',
    note: 'How large the swings are that investors expect in US shares.',
  },
];

export const breakdownBars = (breakdown) =>
  RISK_COMPONENTS.map(({ key, name, note }) => ({ key, name, note, value: breakdown?.[`${key}_contribution`] }))
    .filter((item) => item.value != null)
    .sort((a, b) => b.value - a.value)
    .map((item) => ({ ...item, label: `${item.value.toFixed(1)}%` }));

export const moverBars = (changes) =>
  RISK_COMPONENTS.map(({ key, name }) => ({ key, name, value: changes?.[key] }))
    .filter((item) => item.value != null)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));

const signalName = (market, signal) =>
  ({
    equity: 'shares',
    vix: 'volatility index',
    fx: MARKETS[market]?.currency ?? 'currency',
    bond: 'bond yields',
    commodity: MARKETS[market]?.commodity ?? 'a commodity',
  })[signal] ?? signal;

const listSignals = (market, signals) => {
  if (!signals?.length) return null;
  const names = signals.map((signal) => signalName(market, signal));
  const text = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return `Based on ${text}.`;
};

export const countryBars = (marketScores) =>
  Object.entries(marketScores ?? {})
    .filter(([, details]) => details?.score != null)
    .sort(([, a], [, b]) => b.score - a.score)
    .map(([key, details]) => ({
      key,
      name: details.label ?? key,
      value: details.score,
      label: details.score.toFixed(1),
      note: listSignals(key, details.signals),
    }));
