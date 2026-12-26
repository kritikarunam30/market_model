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
      className={`inline-block rounded-lg border px-4 py-2 text-sm ${
        isStale
          ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
          : 'border-white/10 bg-white/5 text-gray-300'
      }`}
    >
      Data as of <strong className="font-semibold">{label}</strong>
      {isStale && ` (${ageInDays} days old). Figures may not reflect today's markets.`}
    </p>
  );
};

export default DataFreshness;
