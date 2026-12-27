import LoadState from './LoadState';

const BADGE_COLORS = {
  low: 'border-muted/40 bg-muted/10 text-soft',
  medium: 'border-caution/40 bg-caution/10 text-caution',
  high: 'border-danger/40 bg-danger/10 text-danger',
};

const MetricCard = ({ id, title, value, unit, badge, subtitle, changes, details, trend, icon, state, className = '' }) => {
  if (state && !state.data) {
    return (
      <div id={id} className={`panel scroll-mt-20 p-4 md:p-5 ${className}`}>
        <h2 className="mb-3 text-sm text-muted">{title}</h2>
        <LoadState state={state} name={`the ${title.toLowerCase()}`} />
      </div>
    );
  }

  const trendColor = !trend ? 'text-soft' : trend > 0 ? 'text-danger' : 'text-soft';

  const isNumber = Number.isFinite(Number.parseFloat(value)) && unit != null;

  return (
    <div id={id} className={`panel scroll-mt-20 p-4 md:p-5 ${className}`}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-muted text-sm mb-1">{title}</h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className={`font-semibold text-ink ${isNumber ? 'font-mono text-3xl' : 'text-2xl'}`}>
              {value}
              {unit && <span className="ml-2 text-lg font-medium text-muted">{unit}</span>}
            </p>
            {badge && (
              <span
                className={`rounded-full border px-3 py-0.5 text-sm font-semibold ${
                  BADGE_COLORS[badge.toLowerCase()] ?? 'border-line bg-page text-soft'
                }`}
              >
                {badge}
              </span>
            )}
          </div>
        </div>
        {icon && (
          <div className="text-muted text-2xl">{icon}</div>
        )}
      </div>
      {subtitle && (
        <p className={`text-sm ${trendColor}`}>{subtitle}</p>
      )}
      {changes?.length > 0 && (
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {changes.map(({ label, value: change }) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className={`font-mono font-medium ${change > 0 ? 'text-danger' : 'text-soft'}`}>
                {change > 0 ? '▲ +' : change < 0 ? '▼ −' : ''}
                {Math.abs(change).toFixed(2)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {details && (
        <details className="mt-3 text-sm text-muted">
          <summary className="w-fit cursor-pointer rounded text-soft hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            Details<span className="sr-only"> about {title}</span>
          </summary>
          <p className="mt-2">{details}</p>
        </details>
      )}
    </div>
  );
};

export default MetricCard;
