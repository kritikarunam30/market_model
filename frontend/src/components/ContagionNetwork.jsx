import { Suspense, useMemo, useState } from "react";
import PlotModule from "react-plotly.js";
import worldOutline from "plotly.js/dist/topojson/world_110m.json";
import RangeButtons from "./RangeButtons";

const Plot = PlotModule?.default?.default ?? PlotModule?.default ?? PlotModule;

// Plotly otherwise downloads this outline from its own site on every visit, and throws an
// error if the map is closed before the download finishes.
window.PlotlyGeoAssets ??= {};
window.PlotlyGeoAssets.topojson ??= {};
window.PlotlyGeoAssets.topojson.world_110m = worldOutline;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const toNumberOrNull = (value) => {
  // Number(null) is 0, which would show missing data as a real zero.
  if (value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatNumeric = (value, decimals = 3) => {
  const parsed = toNumberOrNull(value);
  return parsed == null ? "N/A" : parsed.toFixed(decimals).replace(/^-(0\.?0*)$/, "$1");
};

const formatLabel = (value) => {
  if (typeof value !== "string" || !value.trim()) return "Unknown";
  return value
    .replace(/_/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const MARKET_TO_ISO3 = {
  us: "USA",
  usa: "USA",
  united_states: "USA",
  us_market: "USA",
  us_market_sp_500: "USA",
  sp_500: "USA",
  s_p_500: "USA",
  dxy: "USA",
  usd_index: "USA",
  us_dollar_index: "USA",
  global_vix: "USA",
  global_volatility_index: "USA",
  vix: "USA",
  fx: "USA",
  usd_inr_exchange_rate: "USA",
  uk: "GBR",
  gb: "GBR",
  united_kingdom: "GBR",
  britain: "GBR",
  japan: "JPN",
  jp: "JPN",
  china: "CHN",
  cn: "CHN",
  germany: "DEU",
  de: "DEU",
  hong_kong: "HKG",
  hongkong: "HKG",
  hk: "HKG",
  france: "FRA",
  fr: "FRA",
  singapore: "SGP",
  sg: "SGP",
  australia: "AUS",
  au: "AUS",
  canada: "CAN",
  ca: "CAN",
};

const TOGETHER_COLORS = ["#facc15", "#f97316", "#dc2626"];
const OPPOSITE_COLORS = ["#7dd3fc", "#2563eb"];

// Runs from -1 to 1: blues for moving in opposite directions, warm colours for moving together.
const CORRELATION_COLORS = [
  [0, OPPOSITE_COLORS[1]],
  [0.5, OPPOSITE_COLORS[0]],
  [0.5, TOGETHER_COLORS[0]],
  [0.75, TOGETHER_COLORS[1]],
  [1, TOGETHER_COLORS[2]],
];

const barGradient = (correlation) =>
  `linear-gradient(to right, ${(correlation < 0 ? OPPOSITE_COLORS : TOGETHER_COLORS).join(", ")})`;

const PERIODS = [
  {
    label: "60D",
    name: "Last 60 trading days",
    key: "60d",
    description: "Based on the last 60 trading days. Short periods swing more, so ignore small differences.",
  },
  { label: "1Y", name: "Last year", key: "1y", description: "Based on the last year of data." },
  { label: "All", name: "All data", key: "all", description: "Averaged over all available data, which can hide recent shifts." },
];

const INDIA_POINT = { lat: 22, lon: 79 };

// Markets the world map has no shape for, so they are drawn as dots instead.
const MARKET_POINTS = {
  hong_kong: { lat: 22.3, lon: 114.2 },
};

const HOVER_TEMPLATE =
  "<b>%{customdata[0]}</b><br>" +
  "Correlation with India: %{customdata[1]}<br>" +
  "Macro stress score: %{customdata[2]}<extra></extra>";

const normalizeMarketKey = (value) => {
  if (value == null) return "";

  return String(value)
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
};

const resolveIso3 = (row) => {
  const market = normalizeMarketKey(row?.market);
  const country = normalizeMarketKey(row?.country);

  if (/^[a-z]{3}$/.test(market)) return market.toUpperCase();
  if (/^[a-z]{3}$/.test(country)) return country.toUpperCase();

  return MARKET_TO_ISO3[market] || MARKET_TO_ISO3[country] || null;
};

const resolveMacroScore = (market, macroScores) => {
  if (!macroScores || typeof macroScores !== "object") return null;

  const key = normalizeMarketKey(market);
  if (!key) return null;

  const aliases = [
    key,
    key.replace(/_market$/, ""),
    key.replace(/_equity$/, ""),
    key.replace(/_equity_close$/, ""),
  ];

  for (const alias of aliases) {
    const direct = macroScores[alias]?.score;
    const parsedDirect = toNumberOrNull(direct);
    if (parsedDirect != null) return parsedDirect;
  }

  const matchedKey = Object.keys(macroScores).find((candidate) => normalizeMarketKey(candidate) === key);
  const parsedMatched = toNumberOrNull(macroScores?.[matchedKey]?.score);
  return parsedMatched != null ? parsedMatched : null;
};

const normalizeHeatmapRows = (data) => {
  if (!data) return [];

  if (Array.isArray(data)) {
    return data
      .map((item) => {
        const marketCode = item?.market || item?.id || item?.source;
        return {
          market: marketCode,
          country: item?.country,
          influence_score: toNumberOrNull(item?.influence_score),
          correlation_score: toNumberOrNull(item?.correlation_score),
          granger_score: toNumberOrNull(item?.granger_score),
          var_score: toNumberOrNull(item?.var_score),
          lag_days: toNumberOrNull(item?.lag_days),
          p_value: toNumberOrNull(item?.p_value),
        };
      })
      .filter((item) => item.market);
  }

  const nodes = Array.isArray(data?.nodes) ? data.nodes : [];
  const edges = Array.isArray(data?.edges) ? data.edges : [];

  if (!nodes.length && !edges.length) return [];

  // Backward compatibility for legacy node-edge payloads.
  const indiaNode = nodes.find((node) => String(node?.id).toLowerCase() === "india");
  const targetId = indiaNode?.id || "india";

  const rows = edges
    .filter((edge) => edge?.source === targetId || edge?.target === targetId)
    .map((edge) => {
      const market = edge.source === targetId ? edge.target : edge.source;
      const influence = toNumberOrNull(edge?.weight);
      return {
        market,
        country: formatLabel(String(market || "")),
        influence_score: influence == null ? null : Math.abs(influence),
        windows: edge?.windows,
        correlation_score: influence,
        granger_score: null,
        var_score: null,
        lag_days: null,
        p_value: null,
      };
    });

  return rows.filter((item) => item.market && String(item.market).toLowerCase() !== "india");
};

// Swap in the correlation for the chosen period. Rows without periods keep their one value.
const applyPeriod = (row, periodKey) => {
  if (!row.windows) return row;
  const correlation = toNumberOrNull(row.windows[periodKey]);
  return {
    ...row,
    correlation_score: correlation,
    influence_score: correlation == null ? null : Math.abs(correlation),
  };
};

const ContagionNetwork = ({ data, macroScores = {} }) => {
  const [periodLabel, setPeriodLabel] = useState("All");
  const period = PERIODS.find((option) => option.label === periodLabel);

  const rows = useMemo(() => normalizeHeatmapRows(data), [data]);
  const hasPeriods = rows.some((row) => row.windows);

  const markets = useMemo(
    () =>
      rows
        .map((row) => applyPeriod(row, period.key))
        .filter((row) => row.influence_score != null)
        .map((row) => ({ ...row, value: clamp(row.correlation_score ?? row.influence_score, -1, 1) }))
        .sort((a, b) => b.value - a.value)
        .map((row) => ({
          key: normalizeMarketKey(row.market),
          name: macroScores?.[row.market]?.label || row.country || formatLabel(row.market),
          value: row.value,
          correlation: formatNumeric(row.value, 2),
          stress: formatNumeric(
            toNumberOrNull(row?.macro_score) ?? toNumberOrNull(row?.macroStressScore) ?? resolveMacroScore(row?.market, macroScores),
            2
          ),
          iso3: resolveIso3(row),
          point: MARKET_POINTS[normalizeMarketKey(row.market)],
        })),
    [rows, macroScores, period.key]
  );

  const mapTrace = useMemo(() => {
    const shapes = markets.filter((market) => market.iso3 && !market.point);
    const points = markets.filter((market) => market.point);
    const hoverData = (market) => [market.name, market.correlation, market.stress];

    return [
      {
        type: "choropleth",
        locationmode: "ISO-3",
        locations: shapes.map((market) => market.iso3),
        z: shapes.map((market) => market.value),
        zmin: -1,
        zmax: 1,
        colorscale: CORRELATION_COLORS,
        showscale: false,
        marker: {
          line: { color: "rgba(15, 23, 42, 0.8)", width: 0.6 },
        },
        customdata: shapes.map(hoverData),
        hovertemplate: HOVER_TEMPLATE,
      },
      {
        type: "scattergeo",
        mode: "markers+text",
        lat: points.map((market) => market.point.lat),
        lon: points.map((market) => market.point.lon),
        text: points.map((market) => market.name),
        textposition: "bottom center",
        textfont: { color: "#ffffff", size: 12 },
        marker: {
          size: 11,
          color: points.map((market) => market.value),
          cmin: -1,
          cmax: 1,
          colorscale: CORRELATION_COLORS,
          line: { color: "#ffffff", width: 1 },
        },
        customdata: points.map(hoverData),
        hovertemplate: HOVER_TEMPLATE,
        showlegend: false,
      },
      {
        type: "scattergeo",
        mode: "markers+text",
        lat: [INDIA_POINT.lat],
        lon: [INDIA_POINT.lon],
        text: ["India"],
        textposition: "middle left",
        textfont: { color: "#ffffff", size: 12 },
        marker: { size: 11, color: "#ffffff" },
        hovertemplate: "<b>India</b><br>Every correlation is measured against this market<extra></extra>",
        showlegend: false,
      },
    ];
  }, [markets]);

  const mapLayout = useMemo(
    () => ({
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      margin: { t: 0, r: 0, b: 0, l: 0 },
      dragmode: false,
      geo: {
        projection: { type: "equirectangular" },
        // Crop open ocean and Antarctica so the markets are larger, mostly for phones.
        lonaxis: { range: [-130, 155] },
        lataxis: { range: [-55, 80] },
        bgcolor: "rgba(0,0,0,0)",
        showframe: false,
        showcoastlines: false,
        showland: true,
        landcolor: "rgba(148, 163, 184, 0.20)",
        showcountries: true,
        countrycolor: "rgba(15, 23, 42, 0.7)",
        showocean: true,
        oceancolor: "rgba(15, 23, 42, 0.32)",
      },
      font: { color: "#ffffff", family: "Inter" },
    }),
    []
  );

  const mapConfig = useMemo(
    () => ({
      responsive: true,
      displayModeBar: false,
      scrollZoom: false,
      doubleClick: false,
    }),
    []
  );

  if (!markets.length && !hasPeriods) {
    return (
      <div className="rounded-xl border border-neon-green/20 bg-black/20 p-8 text-center">
        <h3 className="text-lg font-semibold text-white mb-2">India-Centric Global Influence Map</h3>
        <p className="text-sm text-gray-300">No country-level influence data is available yet. Please refresh after data processing completes.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-white">India-Centric Global Influence Map</h3>
          <p className="text-sm text-gray-300 mt-1">
            How closely each market moves with India on the same day. 1 means they always move together, 0 means
            no link, and below 0 means they tend to move in opposite directions.
          </p>
        </div>
        {hasPeriods && (
          <RangeButtons
            groupLabel="Correlation time period"
            options={PERIODS}
            selected={periodLabel}
            onSelect={setPeriodLabel}
          />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-center">
        <div className="rounded-xl border border-neon-green/20 bg-slate-950/40 p-2 md:p-4">
          <Suspense fallback={<div className="h-[160px] sm:h-[360px] flex items-center justify-center text-gray-300">Loading map...</div>}>
            <div className="h-[160px] sm:h-[360px]">
              <Plot
                data={mapTrace}
                layout={mapLayout}
                config={mapConfig}
                style={{ width: "100%", height: "100%" }}
                useResizeHandler={true}
              />
            </div>
          </Suspense>
        </div>

        <div>
          <h4 className="font-semibold text-white">Correlation with India</h4>
          {hasPeriods && (
            <p role="status" className="mt-1 text-xs text-gray-400">
              {markets.length ? period.description : "Not enough data for this period."}
            </p>
          )}
          <ol className="mt-3 space-y-4">
            {markets.map((market) => (
              <li key={market.key}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-white">{market.name}</span>
                  <span className="font-semibold tabular-nums text-white">{market.correlation}</span>
                </div>
                {/* The gradient spans the whole track, so each bar ends in its map colour. */}
                <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full"
                    style={{
                      background: barGradient(market.value),
                      clipPath: `inset(0 ${(1 - Math.abs(market.value)) * 100}% 0 0 round 9999px)`,
                    }}
                  />
                </div>
                <p className="mt-1 text-xs text-gray-400">Macro stress score: {market.stress}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <p className="text-sm text-gray-400">
        US markets open after India&apos;s close, so much of their effect on India shows up the next day and not in these same-day figures.
      </p>
    </div>
  );
};

export default ContagionNetwork;
