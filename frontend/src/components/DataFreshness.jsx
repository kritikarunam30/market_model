const STALE_AFTER_DAYS = 5;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const DataFreshness = ({ date }) => {
  // Market dates are plain calendar days, so compare them in UTC to avoid timezone shifts.
  const marketDay = new Date(`${String(date ?? '').slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(marketDay.getTime())) return null;

  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const ageInDays = Math.round((today - marketDay.getTime()) / MS_PER_DAY);
  const isStale = ageInDays > STALE_AFTER_DAYS;

  const label = marketDay.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <p
      className={`inline-block rounded-md border px-3 py-1.5 text-sm ${
        isStale
          ? 'border-caution/40 bg-caution/10 text-caution'
          : 'border-line bg-panel text-soft'
      }`}
    >
      Data as of <strong className="font-semibold">{label}</strong>
      {isStale && ` (${ageInDays} days old). Figures may not reflect today's markets.`}
    </p>
  );
};

export default DataFreshness;
