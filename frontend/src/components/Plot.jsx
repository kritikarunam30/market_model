import { lazy } from 'react';

// Plotly is most of the app's download, so fetch it only when a chart is on screen.
// The bundle covers line, area and map charts; other chart types need a different one.
const Plot = lazy(() => import('./PlotlyBundle'));

export default Plot;
