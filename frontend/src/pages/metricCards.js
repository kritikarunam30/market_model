// Plain-language text for the dashboard's metric cards. The caption is always visible;
// the statistics behind it go in `details`, which the card shows on request.

const formatDay = (value) => {
  const parsed = new Date(`${String(value ?? "").slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

const formatPValue = (p) => (p < 0.001 ? "p < 0.001" : `p = ${p.toFixed(3)}`);

const tradingDays = (count) => `${count} trading day${count === 1 ? "" : "s"}`;

const CHANGE_LABELS = { "1d": "1 day", "1w": "1 week", "1m": "1 month" };

const describeLevel = (context) => {
  if (context?.percent_of_days_below == null) return "How stressed India's market looks.";
  // Some days are always equal or higher, even if only the latest one, so never say 100%.
  const percent = Math.min(99, Math.round(context.percent_of_days_below));
  const since = String(context.since).slice(0, 4);
  return percent === 0
    ? `Among the calmest days since ${since}.`
    : `Higher than ${percent}% of days since ${since}.`;
};

const riskCard = (risk) => {
  const current = risk?.current;
  return {
    title: "Systemic Risk Score",
    value: current?.risk_index?.toFixed(2) ?? "N/A",
    unit: current ? "/ 100" : null,
    badge: current?.risk_label,
    subtitle: `${describeLevel(current?.context)} 0 is calm, 100 is extreme.`,
    changes: Object.entries(current?.context?.changes ?? {})
      .filter(([, value]) => value != null)
      .map(([period, value]) => ({ label: CHANGE_LABELS[period] ?? period, value })),
    details:
      "Low is up to 33, Medium is 33 to 66 and High is above 66. The score combines stress in India, " +
      "stress in six other markets, the VIX, India's fall from its peak, and how closely India is moving with the world.",
  };
};

const timingCard = (varData) => {
  const driver = varData?.strongest_driver;
  if (driver?.lag_days == null) {
    return {
      title: "Contagion Timing",
      value: "N/A",
      subtitle: varData && "No clear delayed effect on India was found.",
    };
  }
  const when = driver.lag_days === 1 ? "the next trading day" : `after ${tradingDays(driver.lag_days)}`;
  return {
    title: "Contagion Timing",
    value: tradingDays(driver.lag_days),
    subtitle: `India's strongest reaction to the ${driver.source} comes ${when}.`,
    details:
      `From a VAR model that looks back ${tradingDays(varData.lag_order)}. The strongest effect on India is at ` +
      `lag ${driver.lag_days}, with a coefficient of ${driver.coefficient.toFixed(2)}.`,
  };
};

const sourceCard = (granger) => {
  if (!granger?.top_source) {
    return {
      title: "Contagion Source",
      value: "N/A",
      subtitle: granger && "No likely source market was found.",
    };
  }
  const isClear = granger.p_value < 0.05;
  const window = granger.best_lag === 1 ? "the past trading day" : `the past ${granger.best_lag} trading days together`;
  return {
    title: "Contagion Source",
    value: granger.top_source,
    subtitle: isClear
      ? "Its past moves are the best guide to India's next move, out of the S&P 500, USD/INR and the VIX."
      : "None of the S&P 500, USD/INR or the VIX clearly predicts India's next move. This one comes closest.",
    details:
      `From a Granger causality test using ${window} (${formatPValue(granger.p_value)}). ` +
      "It shows which market helps predict India, not proof that it causes the move.",
  };
};

const forecastCard = (forecast, metrics) => {
  const card = {
    title: "Next-Day Risk Forecast",
    value: forecast?.forecast_next_day_risk?.toFixed(2) ?? "N/A",
    unit: forecast?.forecast_next_day_risk != null ? "/ 100" : null,
    subtitle: "Predicted score for the next trading day.",
    details: forecast?.confidence_note,
  };

  const change = forecast?.predicted_change;
  if (change == null) return card;

  const move =
    change === 0
      ? "No change from the latest score"
      : `${change > 0 ? "Up" : "Down"} ${Math.abs(change).toFixed(2)} from the latest score`;

  const error = metrics?.mae;
  const noChangeError = metrics?.baseline_mae;
  if (error == null || !noChangeError) return { ...card, subtitle: `${move}.` };

  const ratio = error / noChangeError;
  const verdict = ratio < 0.95 ? "more accurate than" : ratio > 1.05 ? "less accurate than" : "about as accurate as";
  const size = Math.abs(change) <= error ? "within" : "more than";

  return {
    ...card,
    subtitle:
      `${move}, ${size} the typical error of ${error.toFixed(2)} points. ` +
      `So far this model is ${verdict} assuming no change.`,
    details:
      `XGBoost model, tested on ${metrics.n_test} trading days from ${formatDay(metrics.test_start_date)} to ` +
      `${formatDay(metrics.test_end_date)}. Average error was ${error.toFixed(2)} points, against ` +
      `${noChangeError.toFixed(2)} for assuming no change. ${forecast.confidence_note ?? ""}`.trim(),
  };
};

export const buildMetricCards = ({ risk, varData, grangerData, forecastData, forecastMetrics }) => [
  riskCard(risk),
  timingCard(varData),
  sourceCard(grangerData),
  forecastCard(forecastData, forecastMetrics),
];
