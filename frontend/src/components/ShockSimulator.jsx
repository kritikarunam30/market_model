import { Suspense, useMemo, useState } from 'react';
import { COLORS, FONT_MONO, FONT_SANS } from '../theme';
import LoadState from './LoadState';
import Plot from './Plot';
import RangeButtons from './RangeButtons';
import Section from './Section';

// `describe` finishes the sentence "If ... in one day".
const SHOCKS = [
  { label: 'S&P 500', name: 'US shares', code: 'us', start: -3, step: 0.5, describe: (move) => `the S&P 500 ${move}` },
  { label: 'USD/INR', name: 'US dollar in rupees', code: 'fx', start: 1, step: 0.25, describe: (move) => `the US dollar ${move} against the rupee` },
  { label: 'VIX', name: 'US volatility index', code: 'global_vix', start: 30, step: 5, describe: (move) => `the VIX ${move}` },
];

const CHART_HEIGHT = 'h-[260px]';
const AXIS_LIMITS = [0.5, 1, 2, 3, 5, 10, 20];

const formatPercent = (value) => {
  const size = Math.abs(value).toFixed(2);
  if (Number(size) === 0) return '0.00%';
  return `${value > 0 ? '+' : '−'}${size}%`;
};

const describeMove = (size) => `${size < 0 ? 'fell' : 'rose'} ${Math.abs(size)}%`;

const Result = ({ title, point }) => (
  <div>
    <dt className="text-sm text-muted">{title}</dt>
    <dd>
      <span className="font-mono text-2xl font-semibold text-ink">{formatPercent(point.effect)}</span>
      <span className="mt-0.5 block text-xs text-muted">
        95% range <span className="font-mono">{formatPercent(point.low)}</span> to{' '}
        <span className="font-mono">{formatPercent(point.high)}</span>
      </span>
      {point.low <= 0 && point.high >= 0 && (
        <span className="mt-0.5 block text-xs text-soft">Too small to tell apart from no effect.</span>
      )}
    </dd>
  </div>
);

const ShockSimulator = ({ state }) => {
  const [shockLabel, setShockLabel] = useState(SHOCKS[0].label);
  const [sizes, setSizes] = useState(() => Object.fromEntries(SHOCKS.map((shock) => [shock.code, shock.start])));

  const shock = SHOCKS.find((option) => option.label === shockLabel);
  const size = sizes[shock.code];
  const source = state.data?.sources.find((item) => item.source_code === shock.code);

  // Stay within moves that have really happened since 2018, where the model has evidence.
  const smallest = source ? Math.ceil(source.largest_fall / shock.step) * shock.step : 0;
  const largest = source ? Math.floor(source.largest_rise / shock.step) * shock.step : 0;

  // Responses are per 1% move and the model is linear, so scale them to the chosen shock.
  const points = useMemo(
    () =>
      (source?.total_response ?? []).map(({ day, effect, margin }) => ({
        day,
        effect: effect * size,
        low: effect * size - margin * Math.abs(size),
        high: effect * size + margin * Math.abs(size),
      })),
    [source, size]
  );

  const traces = useMemo(() => {
    const x = points.map((point) => point.day);
    return [
      { x, y: points.map((point) => point.low), type: 'scatter', mode: 'lines', line: { width: 0 }, hoverinfo: 'skip' },
      {
        x,
        y: points.map((point) => point.high),
        type: 'scatter',
        mode: 'lines',
        line: { width: 0 },
        fill: 'tonexty',
        fillcolor: `${COLORS.data}2E`,
        hoverinfo: 'skip',
      },
      {
        x,
        y: points.map((point) => point.effect),
        customdata: points.map((point) => [formatPercent(point.effect), formatPercent(point.low), formatPercent(point.high)]),
        type: 'scatter',
        mode: 'lines+markers',
        line: { color: COLORS.data, width: 2 },
        marker: { color: COLORS.data, size: 8 },
        hovertemplate: 'Day %{x}: %{customdata[0]}<br>95% range %{customdata[1]} to %{customdata[2]}<extra></extra>',
      },
    ];
  }, [points]);

  const layout = useMemo(() => {
    const reach = Math.max(0, ...points.flatMap((point) => [Math.abs(point.low), Math.abs(point.high)]));
    const limit = AXIS_LIMITS.find((value) => value >= reach) ?? Math.ceil(reach);
    return {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: { color: COLORS.muted, family: FONT_SANS },
      margin: { t: 8, r: 12, b: 44, l: 48 },
      dragmode: false,
      hovermode: 'closest',
      showlegend: false,
      xaxis: {
        title: { text: 'Trading days after the shock', font: { size: 12 } },
        dtick: 1,
        range: [-0.2, 10.2],
        tickfont: { family: FONT_MONO },
        gridcolor: 'rgba(0,0,0,0)',
        zeroline: false,
      },
      yaxis: {
        range: [-limit, limit],
        ticksuffix: '%',
        nticks: 6,
        tickfont: { family: FONT_MONO },
        gridcolor: COLORS.line,
        zerolinecolor: COLORS.muted,
      },
    };
  }, [points]);

  return (
    <Section
      id="shock"
      title="Shock simulator"
      description="Pick a one-day move in another market to see how India has tended to respond."
      actions={<RangeButtons groupLabel="Market to shock" options={SHOCKS} selected={shockLabel} onSelect={setShockLabel} />}
    >
      <LoadState state={state} name="the simulator" height={260}>
        {(data) => (
          <>
            <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
              <div>
                <label htmlFor="shock-size" className="flex items-baseline justify-between gap-3 text-sm text-soft">
                  One-day move
                  <span className="font-mono text-lg font-semibold text-ink">
                    {size > 0 ? '+' : size < 0 ? '−' : ''}
                    {Math.abs(size)}%
                  </span>
                </label>
                <input
                  id="shock-size"
                  type="range"
                  min={smallest}
                  max={largest}
                  step={shock.step}
                  value={size}
                  aria-valuetext={size === 0 ? 'no move' : describeMove(size)}
                  onChange={(event) => setSizes({ ...sizes, [shock.code]: Number(event.target.value) })}
                  className="mt-2 w-full cursor-pointer rounded accent-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                />
                <div className="flex justify-between font-mono text-xs text-muted">
                  <span>−{Math.abs(smallest)}%</span>
                  <span>+{largest}%</span>
                </div>

                <p className="mt-4 text-sm text-soft">
                  {size === 0
                    ? 'Move the slider to choose a shock.'
                    : `If ${shock.describe(describeMove(size))} in one day, Indian shares have on average moved:`}
                </p>
                {size !== 0 && (
                  <dl className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-1">
                    <Result title="Next trading day" point={points[1]} />
                    <Result title={`After ${data.horizon_days} trading days`} point={points.at(-1)} />
                  </dl>
                )}
              </div>

              <div>
                <h3 className="mb-2 text-sm text-soft">Total move in Indian shares, with a 95% range</h3>
                <Suspense fallback={<div className={`${CHART_HEIGHT} animate-pulse rounded-md bg-line/60`} />}>
                  <div role="img" aria-label={`Line chart of the total move in Indian shares over ${data.horizon_days} trading days`} className={CHART_HEIGHT}>
                    <Plot
                      data={traces}
                      layout={layout}
                      config={{ displayModeBar: false, responsive: true }}
                      style={{ width: '100%', height: '100%' }}
                      useResizeHandler={true}
                    />
                  </div>
                </Suspense>
              </div>
            </div>
            <p className="mt-4 text-sm text-muted">
              The model&apos;s average from past data, not a prediction. India&apos;s real one-day moves usually land within
              about {data.typical_daily_error.toFixed(1)} percentage points of it, and further away in turbulent weeks. It
              assumes no other market moves on the day of the shock, and counts effects from the next trading day.
            </p>
          </>
        )}
      </LoadState>
    </Section>
  );
};

export default ShockSimulator;
