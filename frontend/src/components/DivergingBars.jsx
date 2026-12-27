import { COLORS } from '../theme';

const formatPoints = (value, decimals) => {
  const size = Math.abs(value).toFixed(decimals);
  if (Number(size) === 0) return size;
  return `${value > 0 ? '+' : '−'}${size}`;
};

// Bars either side of a centre line: red raises the risk score and blue lowers it.
// items: [{ key, name, value }]
const DivergingBars = ({ items, decimals = 2 }) => {
  const largest = Math.max(...items.map((item) => Math.abs(item.value)), 10 ** -decimals);

  return (
    <ol className="space-y-2.5 text-sm">
      {items.map((item) => {
        const width = (Math.abs(item.value) / largest) * 50;
        return (
          <li key={item.key}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-soft">{item.name}</span>
              <span className="font-mono font-medium text-ink">{formatPoints(item.value, decimals)}</span>
            </div>
            <div aria-hidden="true" className="relative mt-1 h-2">
              <div className="absolute inset-y-0 left-1/2 w-px bg-muted" />
              <div
                className={`absolute inset-y-0 ${item.value > 0 ? 'rounded-r' : 'rounded-l'}`}
                style={{
                  width: `${width}%`,
                  left: item.value > 0 ? '50%' : `${50 - width}%`,
                  backgroundColor: item.value > 0 ? COLORS.danger : COLORS.data,
                }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export default DivergingBars;
