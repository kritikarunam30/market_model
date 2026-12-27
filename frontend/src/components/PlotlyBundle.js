import createPlotlyComponentModule from 'react-plotly.js/factory';
import Plotly from 'plotly.js/dist/plotly-geo.min.js';
import worldOutline from 'plotly.js/dist/topojson/world_110m.json';

const createPlotlyComponent = createPlotlyComponentModule?.default ?? createPlotlyComponentModule;

// Plotly otherwise downloads this outline from its own site on every visit, and throws an
// error if the map is closed before the download finishes.
window.PlotlyGeoAssets ??= {};
window.PlotlyGeoAssets.topojson ??= {};
window.PlotlyGeoAssets.topojson.world_110m = worldOutline;

export default createPlotlyComponent(Plotly);
