import driversImage from '../assets/home/drivers.webp';
import mapImage from '../assets/home/map.webp';
import moversImage from '../assets/home/movers.webp';
import scoreImage from '../assets/home/score.webp';

// Every box on the dashboard, grouped by the question it answers. `section` is the box's id
// on the dashboard, and `name` matches its title there.
export const DASHBOARD_GUIDE = [
  {
    question: "How stressed is India's market?",
    image: { src: scoreImage, alt: 'The risk score box, showing 12.29 out of 100, marked Low', width: 976, height: 430 },
    boxes: [
      {
        name: 'Systemic Risk Score',
        section: 'score',
        text: 'One number for stress in the market. 0 is calm and 100 is extreme. Up to 33 is low, and above 66 is high.',
      },
      {
        name: 'Risk score over time',
        section: 'history',
        text: 'The same score for every trading day since 2018, so you can see whether today is unusual.',
      },
    ],
  },
  {
    question: 'What is behind the score?',
    image: { src: moversImage, alt: 'The score movers box, listing what pulled the score down and pushed it up over a week', width: 976, height: 794 },
    boxes: [
      {
        name: 'What moved the score',
        section: 'movers',
        text: 'What pushed the score up or pulled it down over the last day, week or month.',
      },
      {
        name: 'What makes up the score',
        section: 'breakdown',
        text: 'The five parts of the score, and how much each one counts for today.',
      },
      {
        name: 'Market stress by country',
        section: 'countries',
        text: 'A stress score for each of the seven markets, compared with its own past.',
      },
    ],
  },
  {
    question: 'What might happen next?',
    image: { src: driversImage, alt: 'The forecast drivers box, listing the inputs that push the forecast up or down', width: 976, height: 860 },
    boxes: [
      {
        name: 'Next-Day Risk Forecast',
        section: 'forecast',
        text: 'A machine learning estimate of the next trading day’s score, and how accurate it has been so far.',
      },
      {
        name: 'What is behind the forecast',
        section: 'drivers',
        text: 'The inputs that move that estimate the most.',
      },
    ],
  },
  {
    question: 'Which markets does India follow?',
    image: { src: mapImage, alt: 'A world map colouring six markets by how closely they move with India', width: 1188, height: 804 },
    boxes: [
      {
        name: 'Contagion Timing',
        section: 'timing',
        text: 'How many trading days India takes to react to its strongest outside influence.',
      },
      {
        name: 'Contagion Source',
        section: 'source',
        text: 'Which best predicts India’s next move: US shares, the rupee, or the VIX, which measures expected swings in US shares.',
      },
      {
        name: 'Shock simulator',
        section: 'shock',
        text: 'Pick a sudden rise or fall in one of those three, and see how India has responded on average.',
      },
      {
        name: 'How closely markets move with India',
        section: 'map',
        text: 'A map of which markets rise and fall together with India.',
      },
    ],
  },
];

// Prices are downloaded early each morning from Tuesday to Saturday, India time.
export const PRICE_CALENDAR = [
  { visit: 'Tue', prices: 'Mon' },
  { visit: 'Wed', prices: 'Tue' },
  { visit: 'Thu', prices: 'Wed' },
  { visit: 'Fri', prices: 'Thu' },
  { visit: 'Sat', prices: 'Fri' },
  { visit: 'Sun', prices: 'Fri' },
  { visit: 'Mon', prices: 'Fri' },
];

export const BUILD_STEPS = [
  {
    title: 'Collect',
    text: 'Python downloads closing prices for shares, currencies, commodities, bond yields and volatility.',
    tools: 'yfinance, pandas',
  },
  {
    title: 'Score',
    text: 'Each signal is scaled from 0 to 100 against its own history, then combined into one score.',
    tools: 'pandas, NumPy',
  },
  {
    title: 'Model',
    text: 'VAR and Granger tests measure which markets India follows. XGBoost forecasts the next day.',
    tools: 'statsmodels, XGBoost',
  },
  {
    title: 'Show',
    text: 'An API sends the results to this site, which draws the charts in your browser.',
    tools: 'FastAPI, React, Tailwind CSS, Plotly',
  },
];
