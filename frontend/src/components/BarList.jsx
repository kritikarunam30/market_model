import { COLORS } from '../theme';

// Ranked horizontal bars, each with its name, value and an optional note.
// items: [{ key, name, value, label, note, color }]. `max` is the value of a full bar.
const BarList = ({ items, max, className = '' }) => {
  return (
    <ol className={className}>
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-ink">{item.name}</span>
            <span className="font-mono font-medium text-ink">{item.label}</span>
          </div>
          <div aria-hidden="true" className="mt-1 h-2 rounded-r bg-line">
            <div
              className="h-full rounded-r"
              style={{
                backgroundColor: item.color ?? COLORS.data,
                width: `${Math.min(100, (Math.abs(item.value) / max) * 100)}%`,
              }}
            />
          </div>
          {item.note && <p className="mt-1 text-xs text-muted">{item.note}</p>}
        </li>
      ))}
    </ol>
  );
};

export default BarList;
