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
