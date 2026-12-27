import axios from "axios";

// Set VITE_API_URL when building for a deployed backend. It defaults to the local one.
const API_URL = (import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${API_URL}/api`,
  // Free hosts can take about a minute to wake up, so only give up well after that.
  timeout: 90_000,
});

export const fetchRiskIndex = async () => {
  const res = await api.get("/risk-index", { params: { history_range: "all" } });
  return res.data;
};

export const fetchVarAnalysis = async () => {
  const res = await api.get("/var-analysis");
  return res.data;
};

export const fetchGrangerAnalysis = async () => {
  const res = await api.get("/granger-analysis");
  return res.data;
};

export const fetchShockResponse = async () => {
  const res = await api.get("/shock-response");
  return res.data;
};

export const fetchForecast = async () => {
  const res = await api.get("/ml-forecast");
  return res.data;
};

export const fetchForecastMetrics = async () => {
  const res = await api.get("/ml-forecast-metrics");
  return res.data;
};

export const fetchNetwork = async () => {
  const res = await api.get("/contagion-network");
  return res.data;
};

export const fetchUpdateStatus = async () => {
  const res = await api.get("/data-update");
  return res.data;
};

export const startUpdate = async () => {
  const res = await api.post("/data-update");
  return res.data;
};
