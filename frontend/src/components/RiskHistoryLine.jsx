import { useMemo } from 'react';
import { COLORS } from '../theme';

const TOP = 92;
const YEARS = [2018, 2020, 2022, 2024, 2026];
const LEVELS = [
  { value: 33, label: 'Medium' },
  { value: 66, label: 'High' },
];
// More points than this cannot be told apart, and would only slow the page down.
const MAX_POINTS = 700;

const toTime = (date) => Date.parse(`${String(date).slice(0, 10)}T00:00:00Z`);
const formatDate = (time, options) => new Date(time).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
const toBottom = (value) => `${(value / TOP) * 100}%`;

// The whole score history as one plain line, for the home page. It fills the height its
// container leaves free. It is drawn as SVG because the dashboard's chart library is far
// larger than the rest of the page.
const RiskHistoryLine = ({ history, riskLabel }) => {
  const chart = useMemo(() => {
    const points = history.map((row) => ({ time: toTime(row.date), value: row.risk_index }));
    const [first, latest] = [points[0], points.at(-1)];
    const highest = points.reduce((best, point) => (point.value > best.value ? point : best));
    const toX = (time) => ((time - first.time) / (latest.time - first.time)) * 100;

    const step = Math.ceil(points.length / MAX_POINTS);
    const line = points
      .filter((point, index) => index % step === 0 || point === highest || point === latest)
      .map((point) => `${toX(point.time).toFixed(2)},${(TOP - point.value).toFixed(2)}`)
      .join(' L');

    return { latest, highest, toX, line };
  }, [history]);

  const { latest, highest, toX, line } = chart;
  const highestMonth = formatDate(highest.time, { month: 'long', year: 'numeric' });
  const latestDay = formatDate(latest.time, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <figure
      className="flex flex-1 flex-col"
      role="img"
      aria-label={`India's daily risk score since 2018. The highest was ${highest.value.toFixed(1)} in ${highestMonth}. The latest is ${latest.value.toFixed(2)}, on ${latestDay}.`}
    >
      <div className="relative min-h-56 flex-1">
        {LEVELS.map((level) => (
          <div key={level.value} className="absolute inset-x-0 border-t border-line" style={{ bottom: toBottom(level.value) }}>
            <span className="absolute bottom-1 left-0 text-xs text-muted">
              {level.label}
              <span className="hidden sm:inline"> from {level.value}</span>
            </span>
          </div>
        ))}

        {/* Inset by half the dot, so the dot ends exactly at the page margin. */}
        <div className="absolute inset-y-0 left-0 right-1.5">
          <svg viewBox={`0 0 100 ${TOP}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <path d={`M${line} L100,${TOP} L0,${TOP} Z`} fill={COLORS.data} opacity="0.12" />
            <path
              d={`M${line}`}
              fill="none"
              stroke={COLORS.data}
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <p
            className="absolute pl-3 text-sm leading-tight text-soft"
            style={{ left: `${toX(highest.time)}%`, bottom: toBottom(highest.value - 8) }}
          >
            <span className="block font-mono text-lg font-semibold text-ink">{highest.value.toFixed(1)}</span>
            Highest, {highestMonth}
          </p>

          <div
            className="absolute right-0 w-px bg-muted/60"
            style={{ bottom: toBottom(latest.value), top: `${100 - (47 / TOP) * 100}%` }}
          />
          <span
            className="absolute right-0 h-3 w-3 translate-x-1/2 translate-y-1/2 rounded-full border-2 border-page bg-ink"
            style={{ bottom: toBottom(latest.value) }}
          />
        </div>

        <p
          className="absolute right-0 text-right text-sm leading-tight text-soft"
          style={{ bottom: toBottom(48) }}
        >
          <span className="block font-mono text-lg font-semibold text-ink">{latest.value.toFixed(2)}</span>
          {riskLabel}, {latestDay}
        </p>
      </div>

      <div className="relative h-7 border-t border-line text-xs text-muted">
        {YEARS.map((year) => {
          const x = toX(Date.UTC(year, 0, 1));
          return (
            <span
              key={year}
              className={`absolute top-2 font-mono ${year === YEARS[0] ? 'left-0' : '-translate-x-1/2'}`}
              style={year === YEARS[0] ? undefined : { left: `${x}%` }}
            >
              {year}
            </span>
          );
        })}
      </div>
    </figure>
  );
};

export default RiskHistoryLine;
