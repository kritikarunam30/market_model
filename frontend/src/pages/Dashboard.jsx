import { useEffect, useMemo, useState } from "react";
import ContagionNetwork from "../components/ContagionNetwork";
import DataFreshness from "../components/DataFreshness";
import MetricCard from "../components/MetricCard";
import PlotlyChart from "../components/PlotlyChart";
import {
  fetchRiskIndex,
  fetchVarAnalysis,
  fetchGrangerAnalysis,
  fetchForecast,
  fetchForecastMetrics,
  fetchNetwork,
} from "../api/marketApi";
import { buildMetricCards } from "./metricCards";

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
  const [risk, setRisk] = useState(null);
  const [varData, setVarData] = useState(null);
  const [grangerData, setGrangerData] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [forecastMetrics, setForecastMetrics] = useState(null);
  const [network, setNetwork] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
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

  const metricCards = buildMetricCards({ risk, varData, grangerData, forecastData, forecastMetrics });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [riskData, varRes, grangerRes, forecastRes, metricsRes, networkData] =
          await Promise.all([
            fetchRiskIndex(),
            fetchVarAnalysis(),
            fetchGrangerAnalysis(),
            fetchForecast(),
            // Only adds context to the forecast card, so don't fail the page without it.
            fetchForecastMetrics().catch(() => null),
            fetchNetwork(),
          ]);

        setRisk(riskData);
        setVarData(varRes);
        setGrangerData(grangerRes);
        setForecastData(forecastRes);
        setForecastMetrics(metricsRes);
        setNetwork(networkData);
      } catch (e) {
        setError(e?.response?.data?.detail || e.message || "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    const availableCodes = Object.keys(marketMacroScores);
    if (!availableCodes.length) return;
    if (!marketMacroScores[selectedCountry]) {
      setSelectedCountry(availableCodes[0]);
    }
  }, [marketMacroScores, selectedCountry]);

  if (loading) {
    return (
      <div className="min-h-screen px-4 py-20">
        <div className="max-w-7xl mx-auto text-center text-soft">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen px-4 py-20">
        <div className="max-w-7xl mx-auto text-center text-danger">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <section className="py-10 px-4">
        <div className="max-w-7xl mx-auto">

          <div className="relative z-10">
            <h1 className="text-2xl md:text-3xl font-semibold mb-4 text-center">
              <span className="text-ink">
                Market Contagion Dashboard
              </span>
            </h1>
            <p className="text-center text-soft max-w-3xl mx-auto mb-4">
              Monitor cross-market spillovers, forecast risk levels, and inspect network contagion using the latest available data.
            </p>
            <div className="text-center mb-12">
              <DataFreshness date={risk?.current?.date} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {metricCards.map((card) => (
                <MetricCard key={card.title} {...card} />
              ))}
            </div>

            <div className="panel p-4 md:p-6 mt-8 mb-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <h2 className="text-xl font-semibold text-ink">Country Macro Stress Score</h2>
                <div className="w-full md:w-64">
                  <label className="text-xs uppercase tracking-wide text-muted mb-1 block">
                    Select Country
                  </label>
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
                </div>
              </div>
              <div className="mt-5 rounded-md border border-line bg-page p-4">
                <p className="text-sm text-muted">
                  {selectedCountryDetails?.label || "Selected Country"} macro stress score
                </p>
                <p className="mt-1 font-mono text-3xl font-semibold text-ink">
                  {selectedCountryDetails?.score != null ? selectedCountryDetails.score : "N/A"}
                </p>
                <p className="text-xs text-muted mt-2">
                  Score normalized to 0-100 using market equity, VIX, FX, rates, and commodity indicators.
                </p>
              </div>
            </div>

            <div className="panel p-4 md:p-6 mb-8">
              <h2 className="text-xl font-semibold mb-5 text-center text-ink">
                Breakdown of Risk Score
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {BREAKDOWN_ITEMS.map((item) => (
                  <div key={item.key} className="rounded-md border border-line bg-page p-4">
                    <p className="text-xs uppercase tracking-wide text-muted mb-2">{item.label}</p>
                    <p className="font-mono text-2xl font-semibold text-ink">
                      {riskBreakdown?.[item.key] != null ? `${riskBreakdown[item.key]}%` : "N/A"}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted mt-4">
                Contributions are percentage shares of the current composite risk score.
              </p>         
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 px-4 border-t border-line">
        <div className="max-w-7xl mx-auto">      
          <h2 className="text-xl font-semibold mb-5 text-center text-ink">
            Time Series Visualization
          </h2>
          <PlotlyChart
            history={risk?.history}
            loading={loading}
            error={error}
          />
        </div>
      </section>

      <section className="py-10 px-4 border-t border-line">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl font-semibold mb-5 text-center text-ink">
            India-Centric Global Influence Map
          </h2>
          <div className="panel p-4 md:p-6">
            <ContagionNetwork data={network} macroScores={marketMacroScores} />
          </div>
        </div>
      </section>
    </div>
  );
}