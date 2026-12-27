import { Link, useNavigate } from 'react-router-dom';
import { FaBrain, FaChartLine, FaNetworkWired } from 'react-icons/fa';
import { fetchRiskIndex } from '../api/marketApi';
import useApi from '../api/useApi';
import DataFreshness from '../components/DataFreshness';
import MetricCard from '../components/MetricCard';
import NeonButton from '../components/NeonButton';
import { riskCard } from './metricCards';
import usePageTitle from './usePageTitle';

const FEATURES = [
  {
    icon: FaChartLine,
    title: 'Shock simulator',
    description:
      'See how India has tended to respond to a one-day move in the S&P 500, the rupee or the VIX, from a VAR model.',
    link: '/dashboard#shock',
  },
  {
    icon: FaNetworkWired,
    title: 'Links with India',
    description: 'Compare how closely six markets move with India, over 60 days, a year or since 2018.',
    link: '/dashboard#map',
  },
  {
    icon: FaBrain,
    title: 'Next-day forecast',
    description: "An XGBoost forecast of the next trading day's score, with SHAP values showing what is behind it.",
    link: '/dashboard#forecast',
  },
];

const FACTS = [
  { value: '7', label: 'Markets' },
  { value: '3', label: 'Methods: VAR, Granger and XGBoost' },
  { value: '2018', label: 'First year of data' },
  { value: 'Daily', label: 'Closing prices' },
];

const TECHNOLOGIES = ['React', 'Tailwind CSS', 'Plotly', 'FastAPI', 'pandas', 'statsmodels', 'XGBoost'];

const HomePage = () => {
  const navigate = useNavigate();
  usePageTitle('Market Contagion: how global stress reaches India');
  const riskState = useApi(fetchRiskIndex);
  const openDashboard = () => navigate('/dashboard');

  return (
    <main className="mx-auto max-w-7xl space-y-14 px-4 py-10 md:py-16">
      <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div>
          <h1 className="text-4xl font-semibold leading-tight text-ink md:text-5xl">
            How global market stress reaches India
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-soft">
            This dashboard scores the stress in India&apos;s market from 0 to 100, shows what is driving it, and
            estimates which markets India follows and how quickly.
          </p>
          <div className="mt-8">
            <NeonButton onClick={openDashboard}>Open the dashboard</NeonButton>
          </div>
        </div>
        <div className="space-y-3">
          <MetricCard {...riskCard(riskState.data)} state={riskState} />
          <DataFreshness date={riskState.data?.current?.date} />
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {FACTS.map((fact) => (
          <div key={fact.label} className="panel flex flex-col-reverse justify-end p-4">
            <dt className="text-sm text-muted">{fact.label}</dt>
            <dd className="font-mono text-2xl font-semibold text-ink">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="mb-5 text-2xl font-semibold text-ink">What you can explore</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, link }) => (
            <Link
              key={title}
              to={link}
              className="panel block p-5 transition-colors hover:border-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Icon aria-hidden="true" className="mb-3 text-2xl text-brand" />
              <h3 className="text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-soft">{description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-ink">Built with</h2>
        <ul className="flex flex-wrap gap-2">
          {TECHNOLOGIES.map((technology) => (
            <li key={technology} className="panel px-3 py-1.5 text-sm text-soft">
              {technology}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
};

export default HomePage;
