import driversImage from '../assets/home/drivers.webp';
import historyImage from '../assets/home/history.webp';
import mapImage from '../assets/home/map.webp';
import moversImage from '../assets/home/movers.webp';

// The pictures all have the same shape, so the text below them lines up.
const IMAGE_SIZE = { width: 1120, height: 732 };

// Every box on the dashboard, grouped by the question it answers. `section` is the box's id
// on the dashboard, and `name` matches its title there. Groups with lists of similar length
// sit next to each other.
export const DASHBOARD_GUIDE = [
  {
    question: "How stressed is India's market?",
    image: { ...IMAGE_SIZE, src: historyImage, alt: 'The risk score chart over six months, ending in the Low band' },
    boxes: [
      {
        name: 'Systemic Risk Score',
        section: 'score',
        text: 'One number for market stress, from 0 (calm) to 100 (extreme).',
      },
      {
        name: 'Risk score over time',
        section: 'history',
        text: 'The same score for every trading day since 2018.',
      },
    ],
  },
  {
    question: 'What might happen next?',
    image: { ...IMAGE_SIZE, src: driversImage, alt: 'The forecast drivers box, listing the inputs that push the forecast up or down' },
    boxes: [
      {
        name: 'Next-Day Risk Forecast',
        section: 'forecast',
        text: 'A machine learning estimate of the next day’s score, with its past accuracy.',
      },
      {
        name: 'What is behind the forecast',
        section: 'drivers',
        text: 'The inputs that move that estimate the most.',
      },
    ],
  },
  {
    question: 'What is behind the score?',
    image: { ...IMAGE_SIZE, src: moversImage, alt: 'The score movers box, listing what pulled the score down and pushed it up over a month' },
    boxes: [
      {
        name: 'What moved the score',
        section: 'movers',
        text: 'What pushed it up or down over the last day, week or month.',
      },
      {
        name: 'What makes up the score',
        section: 'breakdown',
        text: 'The five parts of the score, and how much each counts today.',
      },
      {
        name: 'Market stress by country',
        section: 'countries',
        text: 'A score for each of the seven markets, compared with its own past.',
      },
    ],
  },
  {
    question: 'Which markets does India follow?',
    image: { ...IMAGE_SIZE, src: mapImage, alt: 'A world map colouring six markets by how closely they move with India' },
    boxes: [
      {
        name: 'Contagion Timing',
        section: 'timing',
        text: 'How many trading days India takes to react to its strongest outside influence.',
      },
      {
        name: 'Contagion Source',
        section: 'source',
        text: 'Which best predicts India: US shares, the rupee or the VIX (expected US swings).',
      },
      {
        name: 'Shock simulator',
        section: 'shock',
        text: 'Pick a rise or fall in one of those, and see how India has usually responded.',
      },
      {
        name: 'How closely markets move with India',
        section: 'map',
        text: 'Which markets rise and fall together with India.',
      },
    ],
  },
];

export const BUILD_STEPS = [
  {
    title: 'Collect',
    text: 'Python downloads closing prices for shares, currencies, commodities, bonds and volatility.',
    tools: 'yfinance, pandas',
  },
  {
    title: 'Score',
    text: 'Each signal is scaled from 0 to 100 against its own history, then combined.',
    tools: 'pandas, NumPy',
  },
  {
    title: 'Model',
    text: 'VAR and Granger tests find which markets India follows. XGBoost forecasts the next day.',
    tools: 'statsmodels, XGBoost',
  },
  {
    title: 'Show',
    text: 'A daily job saves the results, and this site draws the charts from them.',
    tools: 'FastAPI, React, Tailwind CSS, Plotly',
  },
];
