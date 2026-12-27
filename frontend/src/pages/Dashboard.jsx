import BarList from "../components/BarList";
import ChangeBars from "../components/ChangeBars";
import ContagionNetwork from "../components/ContagionNetwork";
import DataFreshness from "../components/DataFreshness";
import LoadState from "../components/LoadState";
import MetricCard from "../components/MetricCard";
import PlotlyChart from "../components/PlotlyChart";
import ScoreMovers from "../components/ScoreMovers";
import Section from "../components/Section";
import ShockSimulator from "../components/ShockSimulator";
import UpdateButton from "../components/UpdateButton";
import {
  fetchRiskIndex,
  fetchVarAnalysis,
  fetchGrangerAnalysis,
  fetchForecast,
  fetchForecastMetrics,
  fetchNetwork,
  fetchShockResponse,
} from "../api/marketApi";
import useApi from "../api/useApi";
import { driverBars } from "./forecastDrivers";
import { breakdownBars, countryBars } from "./riskComponents";
import { forecastCard, riskCard, sourceCard, timingCard } from "./metricCards";
import usePageTitle from "./usePageTitle";

export default function Dashboard() {
  usePageTitle("Dashboard | Market Contagion");
  const riskState = useApi(fetchRiskIndex);
  const varState = useApi(fetchVarAnalysis);
  const grangerState = useApi(fetchGrangerAnalysis);
  const forecastState = useApi(fetchForecast);
  const shockState = useApi(fetchShockResponse);
  const networkState = useApi(fetchNetwork);
  // Only adds context to the forecast card, which works without it.
  const metricsState = useApi(fetchForecastMetrics);
  const risk = riskState.data;
  const reloadAll = () => {
    [riskState, varState, grangerState, forecastState, metricsState, shockState, networkState].forEach((state) =>
      state.reload()
    );
  };
  const marketMacroScores = risk?.current?.market_macro_scores || {};

  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 pb-14 pt-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink md:text-3xl">Market Contagion Dashboard</h1>
          <p className="mt-1 text-soft">
            How stressed India&apos;s market is, what is driving it, and which markets it follows.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-start gap-2">
          <UpdateButton onUpdated={reloadAll} />
          <DataFreshness date={risk?.current?.date} />
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <MetricCard id="score" {...riskCard(risk)} state={riskState} />
        <PlotlyChart state={riskState} className="lg:col-span-2 lg:row-span-2" />
        <ScoreMovers state={riskState} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section
          id="breakdown"
          title="What makes up the score"
          description="Each part's share of today's score, largest first."
        >
          <LoadState state={riskState} name="the breakdown" height={300}>
            {(data) => (
              <BarList className="space-y-3" max={100} items={breakdownBars(data.current?.breakdown)} />
            )}
          </LoadState>
        </Section>
        <Section
          id="countries"
          title="Market stress by country"
          description="Each score compares a market with its own history since 2018, from 0 (calm) to 100 (extreme). It shows who is unusually stressed today, not who is riskiest."
        >
          <LoadState state={riskState} name="the country scores" height={340}>
            {() => (
              <BarList className="space-y-3" max={100} items={countryBars(marketMacroScores)} />
            )}
          </LoadState>
        </Section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <MetricCard id="forecast" {...forecastCard(forecastState.data, metricsState.data)} state={forecastState} />
        <Section
          id="drivers"
          title="What is behind the forecast"
          description="Risk points each input adds to or takes off the forecast (SHAP values)."
        >
          <LoadState state={forecastState} name="the forecast drivers" height={240}>
            {(data) => {
              const items = driverBars(data);
              return items.length ? (
                <ChangeBars items={items} loweredTitle="Pulls it down" raisedTitle="Pushes it up" stacked />
              ) : (
                <p className="text-sm text-soft">There is not enough data to explain this forecast.</p>
              );
            }}
          </LoadState>
        </Section>
        <div className="grid gap-4">
          <MetricCard id="timing" {...timingCard(varState.data)} state={varState} />
          <MetricCard id="source" {...sourceCard(grangerState.data)} state={grangerState} />
        </div>
      </div>

      <ShockSimulator state={shockState} />

      <ContagionNetwork state={networkState} macroScores={marketMacroScores} />
    </main>
  );
}
