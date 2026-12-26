const BADGE_COLORS = {
  low: 'border-green-500/40 bg-green-500/15 text-green-300',
  medium: 'border-yellow-500/40 bg-yellow-500/15 text-yellow-300',
  high: 'border-red-500/40 bg-red-500/15 text-red-300',
};

const MetricCard = ({ title, value, unit, badge, subtitle, changes, details, trend, icon }) => {
  const trendColor = !trend ? 'text-gray-400' : trend > 0 ? 'text-red-400' : 'text-green-400';

  return (
    <div className="glass rounded-xl p-6 hover:shadow-neon transition-all">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-gray-400 text-sm mb-1">{title}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="text-3xl font-bold text-white">
              {value}
              {unit && <span className="ml-2 text-lg font-normal text-gray-400">{unit}</span>}
            </h3>
            {badge && (
              <span
                className={`rounded-full border px-3 py-0.5 text-sm font-semibold ${
                  BADGE_COLORS[badge.toLowerCase()] ?? 'border-white/20 bg-white/5 text-gray-300'
                }`}
              >
                {badge}
              </span>
            )}
          </div>
        </div>
        {icon && (
          <div className="text-neon-green text-2xl opacity-60">{icon}</div>
        )}
      </div>
      {subtitle && (
        <p className={`text-sm ${trendColor}`}>{subtitle}</p>
      )}
      {changes?.length > 0 && (
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {changes.map(({ label, value: change }) => (
            <div key={label}>
              <dt className="text-gray-400">{label}</dt>
              <dd className={`font-semibold ${change > 0 ? 'text-red-400' : change < 0 ? 'text-green-400' : 'text-gray-300'}`}>
                {change > 0 ? '▲ +' : change < 0 ? '▼ −' : ''}
                {Math.abs(change).toFixed(2)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {details && (
        <details className="mt-3 text-sm text-gray-400">
          <summary className="w-fit cursor-pointer rounded text-gray-300 hover:text-neon-green focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green/50">
            Details<span className="sr-only"> about {title}</span>
          </summary>
          <p className="mt-2">{details}</p>
        </details>
      )}
    </div>
  );
};

export default MetricCard;
