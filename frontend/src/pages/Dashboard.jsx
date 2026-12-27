import { useMemo, useState } from "react";
import ContagionNetwork from "../components/ContagionNetwork";
import DataFreshness from "../components/DataFreshness";
import LoadState from "../components/LoadState";
import MetricCard from "../components/MetricCard";
import PlotlyChart from "../components/PlotlyChart";
import Section from "../components/Section";
import {
  fetchRiskIndex,
  fetchVarAnalysis,
  fetchGrangerAnalysis,
  fetchForecast,
  fetchForecastMetrics,
  fetchNetwork,
} from "../api/marketApi";
import useApi from "../api/useApi";
import { forecastCard, riskCard, sourceCard, timingCard } from "./metricCards";

const BREAKDOWN_ITEMS = [
  {
    key: "india_domestic_contribution",
    label: "India Domestic Macro Contribution",
  },
  {
    key: "global_market_contribution",
    label: "Global Markets Macro Contribution",
  },
  {
    key: "global_vix_contribution",
    label: "Global Volatility Index Contribution (VIX)",
  },
  {
    key: "india_drawdown_contribution",
    label: "India Drawdown Contribution",
  },
  {
    key: "india_global_correlation_contribution",
    label: "India-Global Correlation Contribution",
  },
];

export default function Dashboard() {
  const [selectedCountry, setSelectedCountry] = useState("india");
  const riskState = useApi(fetchRiskIndex);
  const varState = useApi(fetchVarAnalysis);
  const grangerState = useApi(fetchGrangerAnalysis);
  const forecastState = useApi(fetchForecast);
  const networkState = useApi(fetchNetwork);
  // Only adds context to the forecast card, which works without it.
  const { data: forecastMetrics } = useApi(fetchForecastMetrics);
  const risk = riskState.data;
  const riskBreakdown = risk?.current?.breakdown;
  const marketMacroScores = risk?.current?.market_macro_scores || {};

  const countryOptions = useMemo(
    () =>
      Object.entries(marketMacroScores).map(([code, details]) => ({
        code,
        label: details?.label || code,
      })),
    [marketMacroScores]
  );

  const selectedCountryDetails = useMemo(
    () =>
      marketMacroScores[selectedCountry]
      || (countryOptions.length ? marketMacroScores[countryOptions[0].code] : null),
    [marketMacroScores, selectedCountry, countryOptions]
  );

  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink md:text-3xl">Market Contagion Dashboard</h1>
          <p className="mt-1 text-soft">
            How stressed India&apos;s market is, what is driving it, and which markets it follows.
          </p>
        </div>
        <div className="shrink-0">
          <DataFreshness date={risk?.current?.date} />
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <MetricCard {...riskCard(risk)} state={riskState} />
        <PlotlyChart state={riskState} className="lg:col-span-2" />
      </div>

      <Section
        id="breakdown"
        title="What makes up the score"
        description="Contributions are percentage shares of the current composite risk score."
      >
        <LoadState state={riskState} name="the breakdown" height={110}>
          {() => (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
              {BREAKDOWN_ITEMS.map((item) => (
                <div key={item.key} className="rounded-md border border-line bg-page p-4">
                  <p className="mb-2 text-xs uppercase tracking-wide text-muted">{item.label}</p>
                  <p className="font-mono text-2xl font-semibold text-ink">
                    {riskBreakdown?.[item.key] != null ? `${riskBreakdown[item.key]}%` : "N/A"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </LoadState>
      </Section>

      <div className="grid gap-4 lg:grid-cols-3">
        <MetricCard {...forecastCard(forecastState.data, forecastMetrics)} state={forecastState} />
        <MetricCard {...timingCard(varState.data)} state={varState} />
        <MetricCard {...sourceCard(grangerState.data)} state={grangerState} />
      </div>

      <Section
        id="countries"
        title="Country macro stress"
        actions={
          countryOptions.length > 0 && (
            <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full rounded-md border border-line bg-page px-3 py-2 text-ink transition-colors hover:border-muted focus:outline-none focus:ring-2 focus:ring-brand"
              >
                {countryOptions.map((option) => (
                  <option key={option.code} value={option.code} className="bg-panel text-ink">
                    {option.label}
                  </option>
                ))}
              </select>
          )
        }
      >
        <LoadState state={riskState} name="the country scores" height={110}>
          {() => (
            <div className="rounded-md border border-line bg-page p-4">
              <p className="text-sm text-muted">
                {selectedCountryDetails?.label || "Selected Country"} macro stress score
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold text-ink">
                {selectedCountryDetails?.score != null ? selectedCountryDetails.score : "N/A"}
              </p>
              <p className="mt-2 text-xs text-muted">
                Score normalized to 0-100 using market equity, VIX, FX, rates, and commodity indicators.
              </p>
            </div>
          )}
        </LoadState>
      </Section>

      <ContagionNetwork state={networkState} macroScores={marketMacroScores} />
    </main>
  );
}
