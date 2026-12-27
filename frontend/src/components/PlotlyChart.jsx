import { Suspense, useMemo, useState } from 'react';
import { downloadCsv } from './downloadCsv';
import LoadState from './LoadState';
import RangeButtons from './RangeButtons';
import Section from './Section';
import Plot from './Plot';
import { COLORS, FONT_MONO, FONT_SANS } from '../theme';

const COLOR_BY_RISK = {
  low: COLORS.muted,
  medium: COLORS.caution,
  high: COLORS.danger,
};

const RISK_BANDS = [
  { label: 'Low', from: 0, to: 33, color: COLOR_BY_RISK.low },
  { label: 'Medium', from: 33, to: 66, color: COLOR_BY_RISK.medium },
  { label: 'High', from: 66, to: 100, color: COLOR_BY_RISK.high },
];

const RANGES = [
  { label: '6M', name: '6 months', months: 6 },
  { label: '1Y', name: '1 year', months: 12 },
  { label: '5Y', name: '5 years', months: 60 },
  { label: 'All', name: 'All data', months: null },
];

// Market dates are plain calendar days. Converting them through a timezone would show
// the previous day for viewers east of London, so keep the date text as it is.
const toDay = (value) => String(value ?? '').slice(0, 10);

const rangeStart = (latestDay, months) => {
  if (months == null) return '';
  const start = new Date(`${latestDay}T00:00:00Z`);
  start.setUTCMonth(start.getUTCMonth() - months);
  return start.toISOString().slice(0, 10);
};

// Tall enough on wide screens to line up with the two panels beside it.
const CHART_HEIGHT = 'h-[320px] lg:h-[490px]';

const PlotlyChart = ({ state, className = '' }) => {
  const history = state.data?.history;
  const [rangeLabel, setRangeLabel] = useState('6M');

  const chartData = useMemo(() => {
    const allPoints = (Array.isArray(history) ? history : [])
      .filter((row) => row && row.date && row.risk_index != null)
      .map((row) => ({
        date: toDay(row.date),
        riskIndex: Number(row.risk_index),
        riskLabel: String(row.risk_label ?? '').toLowerCase(),
      }))
      .filter((row) => Number.isFinite(row.riskIndex));

    if (!allPoints.length) {
      return { traces: [], points: [], yMax: 100 };
    }

    const latest = allPoints[allPoints.length - 1];
    const start = rangeStart(latest.date, RANGES.find((range) => range.label === rangeLabel).months);
    const points = allPoints.filter((point) => point.date >= start);
    const highest = Math.max(...points.map((point) => point.riskIndex));
    const latestColor = COLOR_BY_RISK[latest.riskLabel] ?? COLORS.data;

    return {
      points,
      // Always show where High begins, even when the line stays far below it.
      yMax: Math.min(100, Math.max(75, highest + 5)),
      traces: [
        {
          x: points.map((point) => point.date),
          y: points.map((point) => point.riskIndex),
          type: 'scatter',
          mode: 'lines+markers',
          line: {
            color: COLORS.data,
            width: 2,
            shape: 'spline',
            smoothing: 1,
          },
          marker: {
            size: 8,
            opacity: 0,
            color: COLORS.data,
          },
          hovertemplate: 'Date: %{x|%Y-%m-%d}<br>Risk Index: %{y:.2f}<extra></extra>',
          name: 'Risk Index',
        },
        {
          x: [latest.date],
          y: [latest.riskIndex],
          type: 'scatter',
          mode: 'markers',
          marker: {
            size: 11,
            color: latestColor,
            line: { width: 2, color: COLORS.ink },
          },
          hovertemplate: 'Latest<br>Date: %{x|%Y-%m-%d}<br>Risk Index: %{y:.2f}<extra></extra>',
          name: 'Latest Point',
        },
      ],
    };
  }, [history, rangeLabel]);

  const downloadRange = () => {
    const { points } = chartData;
    downloadCsv(
      `india-risk-score_${points[0].date}_to_${points.at(-1).date}.csv`,
      ['date', 'risk_score', 'risk_level'],
      points.map((point) => [point.date, point.riskIndex, point.riskLabel])
    );
  };

  const layout = useMemo(
    () => ({
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: { color: COLORS.muted, family: FONT_SANS },
      margin: { t: 8, r: 16, b: 28, l: 32 },
      dragmode: false,
      hovermode: 'closest',
      showlegend: false,
      shapes: RISK_BANDS.map((band) => ({
        type: 'rect',
        layer: 'below',
        xref: 'paper',
        x0: 0,
        x1: 1,
        y0: band.from,
        y1: band.to,
        fillcolor: band.color,
        opacity: 0.08,
        line: { width: 0 },
      })),
      annotations: RISK_BANDS.map((band) => ({
        text: band.label,
        xref: 'paper',
        x: 0.01,
        xanchor: 'left',
        y: band.from,
        yanchor: 'bottom',
        showarrow: false,
        font: { color: band.color, size: 12 },
      })),
      hoverdistance: 100,
      spikedistance: -1,
      xaxis: {
        type: 'date',
        tickfont: { family: FONT_MONO },
        gridcolor: COLORS.line,
        zerolinecolor: COLORS.line,
        automargin: true,
      },
      yaxis: {
        gridcolor: COLORS.line,
        zerolinecolor: COLORS.line,
        tickformat: '.0f',
        tickfont: { family: FONT_MONO },
        range: [0, chartData.yMax],
        automargin: true,
      },
    }),
    [chartData.yMax]
  );

  const config = useMemo(
    () => ({
      displayModeBar: false,
      responsive: true,
      scrollZoom: false,
      doubleClick: false,
    }),
    []
  );

  return (
    <Section
      id="history"
      title="Risk score over time"
      className={className}
      actions={
        history?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <RangeButtons
              groupLabel="Chart time range"
              options={RANGES}
              selected={rangeLabel}
              onSelect={setRangeLabel}
            />
            <button
              type="button"
              title="Download the days shown as a spreadsheet file"
              onClick={downloadRange}
              className="rounded-md border border-line px-3 py-1.5 text-sm text-soft transition-colors hover:border-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Download CSV
            </button>
          </div>
        )
      }
    >
      <LoadState state={state} name="the risk history" height={320}>
        {() =>
          chartData.traces.length ? (
            <Suspense fallback={<div className={`${CHART_HEIGHT} animate-pulse rounded-md bg-line/60`} />}>
              <div className={CHART_HEIGHT}>
                <Plot
                  data={chartData.traces}
                  layout={layout}
                  config={config}
                  style={{ width: '100%', height: '100%' }}
                  useResizeHandler={true}
                />
              </div>
            </Suspense>
          ) : (
            <p className="text-sm text-soft">No risk history available.</p>
          )
        }
      </LoadState>
    </Section>
  );
};

export default PlotlyChart;
