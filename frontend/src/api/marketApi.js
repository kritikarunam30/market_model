import axios from "axios";

// The public site reads the results that the daily update saves in public/data, so it needs
// no server. Development uses the local API. Set VITE_API_URL to use another live API.
const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://127.0.0.1:8000" : "")).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_URL ? `${API_URL}/api` : `${import.meta.env.BASE_URL}data`,
  // Free hosts can take about a minute to wake up, so only give up well after that.
  timeout: 90_000,
});

const fetchResult = async (name, params) => {
  const res = await (API_URL ? api.get(`/${name}`, { params }) : api.get(`/${name}.json`));
  // Some hosts answer with a web page when a file is missing.
  if (typeof res.data !== "object") throw new Error(`No data for ${name}`);
  return res.data;
};

export const fetchRiskIndex = () => fetchResult("risk-index", { history_range: "all" });
export const fetchVarAnalysis = () => fetchResult("var-analysis");
export const fetchGrangerAnalysis = () => fetchResult("granger-analysis");
export const fetchShockResponse = () => fetchResult("shock-response");
export const fetchForecast = () => fetchResult("ml-forecast");
export const fetchForecastMetrics = () => fetchResult("ml-forecast-metrics");
export const fetchNetwork = () => fetchResult("contagion-network");

export const fetchUpdateStatus = async () => {
  // Saved results have no server behind them that could download new prices.
  if (!API_URL) return { allowed: false };
  const res = await api.get("/data-update");
  return res.data;
};

export const startUpdate = async () => {
  const res = await api.post("/data-update");
  return res.data;
};
