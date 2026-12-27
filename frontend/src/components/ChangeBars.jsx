import { COLORS } from '../theme';

const formatPoints = (value) => {
  const size = Math.abs(value).toFixed(2);
  if (Number(size) === 0) return size;
  return `${value > 0 ? '+' : '−'}${size}`;
};

const Group = ({ title, items, color, largest, stacked }) => {
  if (!items.length) return null;

  return (
    <div>
      <h3 className="mb-2 flex items-center gap-2 text-xs font-medium text-muted">
        <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
        {title}
      </h3>
      <ol className={stacked ? 'space-y-3' : 'space-y-2'}>
        {items.map((item) => (
          <li
            key={item.key}
            className={`grid items-center gap-x-3 text-sm ${
              stacked ? 'grid-cols-[minmax(0,1fr)_auto] gap-y-1.5' : 'grid-cols-[8.75rem_minmax(0,1fr)_3.25rem]'
            }`}
          >
            <span className="text-ink">{item.name}</span>
            <span aria-hidden="true" className={stacked ? 'order-last col-span-2' : ''}>
              <span
                className="block h-2.5 rounded-r transition-[width] duration-300"
                style={{ backgroundColor: color, width: `${Math.max(1.5, (Math.abs(item.value) / largest) * 100)}%` }}
              />
            </span>
            <span className="text-right font-mono font-medium text-ink">{formatPoints(item.value)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};

// What lowered and what raised a risk score, as two short lists whose bars share one scale.
// items: [{ key, name, value }]. Use `stacked` where names are too long to share a line with a bar.
const ChangeBars = ({ items, loweredTitle, raisedTitle, stacked = false }) => {
  const largest = Math.max(...items.map((item) => Math.abs(item.value)), 0.01);
  const lowered = { title: loweredTitle, items: items.filter((item) => item.value < 0), color: COLORS.data };
  const raised = { title: raisedTitle, items: items.filter((item) => item.value > 0), color: COLORS.danger };

  // Start with the direction that mattered more.
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const groups = total > 0 ? [raised, lowered] : [lowered, raised];

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <Group key={group.title} {...group} largest={largest} stacked={stacked} />
      ))}
    </div>
  );
};

export default ChangeBars;
