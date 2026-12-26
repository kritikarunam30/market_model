import { Suspense, useEffect, useMemo, useState } from 'react';
import LoadingSpinner from './LoadingSpinner';
import PlotModule from "react-plotly.js";
import { fetchRiskIndex } from '../api/marketApi';

const Plot = PlotModule?.default?.default ?? PlotModule?.default ?? PlotModule;

const COLOR_BY_RISK = {
  low: '#22c55e',
  medium: '#eab308',
  high: '#ef4444',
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

const PlotlyChart = ({ history = [], loading = false, error = '', height = 360, className = '' }) => {
  const [localHistory, setLocalHistory] = useState([]);
  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState('');
  const [rangeLabel, setRangeLabel] = useState('6M');

  const hasExternalHistory = Array.isArray(history) && history.length > 0;

  useEffect(() => {
    if (hasExternalHistory) return;

    let isMounted = true;
    const loadRiskHistory = async () => {
      setLocalLoading(true);
      setLocalError('');
      try {
        const response = await fetchRiskIndex();
        if (!isMounted) return;
        setLocalHistory(Array.isArray(response?.history) ? response.history : []);
      } catch (loadErr) {
        if (!isMounted) return;
        setLocalError(loadErr?.response?.data?.detail || loadErr?.message || 'Failed to load risk data');
      } finally {
        if (isMounted) setLocalLoading(false);
      }
    };

    loadRiskHistory();

    return () => {
      isMounted = false;
    };
  }, [hasExternalHistory]);

  const effectiveHistory = hasExternalHistory ? history : localHistory;
  const displayLoading = Boolean(loading || (!hasExternalHistory && localLoading));
  const displayError = error || (!hasExternalHistory ? localError : '');

  const chartData = useMemo(() => {
    const allPoints = (Array.isArray(effectiveHistory) ? effectiveHistory : [])
      .filter((row) => row && row.date && row.risk_index != null)
      .map((row) => ({
        date: toDay(row.date),
        riskIndex: Number(row.risk_index),
        riskLabel: String(row.risk_label ?? '').toLowerCase(),
      }))
      .filter((row) => Number.isFinite(row.riskIndex));

    if (!allPoints.length) {
      return { traces: [], yMax: 100 };
    }

    const latest = allPoints[allPoints.length - 1];
    const start = rangeStart(latest.date, RANGES.find((range) => range.label === rangeLabel).months);
    const points = allPoints.filter((point) => point.date >= start);
    const highest = Math.max(...points.map((point) => point.riskIndex));
    const lineColor = COLOR_BY_RISK[latest.riskLabel] ?? COLOR_BY_RISK.medium;

    return {
      // Always show where High begins, even when the line stays far below it.
      yMax: Math.min(100, Math.max(75, highest + 5)),
      traces: [
        {
          x: points.map((point) => point.date),
          y: points.map((point) => point.riskIndex),
          type: 'scatter',
          mode: 'lines+markers',
          line: {
            color: lineColor,
            width: 3,
            shape: 'spline',
            smoothing: 1,
          },
          marker: {
            size: 8,
            opacity: 0,
            color: lineColor,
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
            size: 10,
            color: lineColor,
            line: { width: 2, color: '#ffffff' },
          },
          hovertemplate: 'Latest<br>Date: %{x|%Y-%m-%d}<br>Risk Index: %{y:.2f}<extra></extra>',
          name: 'Latest Point',
        },
      ],
    };
  }, [effectiveHistory, rangeLabel]);

  const layout = useMemo(
    () => ({
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(10,10,10,0.65)',
      font: { color: '#ffffff', family: 'Inter' },
      margin: { t: 20, r: 16, b: 56, l: 64 },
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
        opacity: 0.1,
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
        title: { text: 'Date' },
        type: 'date',
        tickformat: '%Y-%m-%d',
        gridcolor: 'rgba(255, 255, 255, 0.10)',
        zerolinecolor: 'rgba(255, 255, 255, 0.15)',
        automargin: true,
      },
      yaxis: {
        title: { text: 'Risk Index' },
        gridcolor: 'rgba(255, 255, 255, 0.10)',
        zerolinecolor: 'rgba(255, 255, 255, 0.15)',
        tickformat: '.0f',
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

  if (displayLoading) {
    return (
      <div className={`w-full rounded-xl shadow-lg bg-black/25 p-4 md:p-6 ${className}`}>
        <h3 className="text-xl font-semibold text-white mb-3">Risk Index Over Time</h3>
        <LoadingSpinner message="Loading risk chart..." />
      </div>
    );
  }

  if (displayError) {
    return (
      <div className={`w-full rounded-xl shadow-lg bg-black/25 p-4 md:p-6 ${className}`}>
        <h3 className="text-xl font-semibold text-white mb-3">Risk Index Over Time</h3>
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
          Failed to load risk chart data: {displayError}
        </div>
      </div>
    );
  }

  if (!chartData.traces.length) {
    return (
      <div className={`w-full rounded-xl shadow-lg bg-black/25 p-4 md:p-6 ${className}`}>
        <h3 className="text-xl font-semibold text-white mb-3">Risk Index Over Time</h3>
        <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-gray-300">
          No risk history available.
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<LoadingSpinner message="Loading chart..." />}>
      <div className={`w-full rounded-xl shadow-lg bg-black/25 p-4 md:p-6 ${className}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-semibold text-white">Risk Index Over Time</h3>
          <div role="group" aria-label="Chart time range" className="flex gap-1">
            {RANGES.map((range) => (
              <button
                key={range.label}
                type="button"
                title={range.name}
                aria-pressed={range.label === rangeLabel}
                onClick={() => setRangeLabel(range.label)}
                className={`rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-green/50 ${
                  range.label === rangeLabel
                    ? 'border-neon-green/30 bg-neon-green/20 text-neon-green'
                    : 'border-white/10 text-gray-300 hover:text-neon-green hover:bg-neon-green/10'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
        <Plot
          data={chartData.traces}
          layout={layout}
          config={config}
          style={{ width: '100%', height }}
          useResizeHandler={true}
        />
      </div>
    </Suspense>
  );
};

export default PlotlyChart;
