import { Link, useNavigate } from 'react-router-dom';
import { fetchRiskIndex } from '../api/marketApi';
import useApi from '../api/useApi';
import LoadState from '../components/LoadState';
import NeonButton from '../components/NeonButton';
import RiskHistoryLine from '../components/RiskHistoryLine';
import { BUILD_STEPS, DASHBOARD_GUIDE } from './homeContent';
import usePageTitle from './usePageTitle';

const HEADING = 'text-xl font-semibold text-ink md:text-2xl';
const SECTION = 'border-t border-line py-10';
// Every section uses these columns, so they all share the same edges and centre line.
const COLUMNS = 'grid gap-x-8 gap-y-10 md:grid-cols-2 xl:gap-x-12';

const formatLongDate = (date) =>
  new Date(`${String(date).slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

const GuideGroup = ({ question, image, boxes }) => (
  <div>
    <h3 className="text-lg font-semibold text-ink">{question}</h3>
    <img {...image} loading="lazy" className="mt-3 h-auto w-full" />
    <dl className="mt-4 space-y-3 text-sm">
      {boxes.map((box) => (
        <div key={box.section}>
          <dt>
            <Link
              to={`/dashboard#${box.section}`}
              className="rounded font-semibold text-ink underline decoration-muted/60 underline-offset-4 transition-colors hover:decoration-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {box.name}
            </Link>
          </dt>
          <dd className="mt-1 text-soft">{box.text}</dd>
        </div>
      ))}
    </dl>
  </div>
);

const HomePage = () => {
  const navigate = useNavigate();
  const riskState = useApi(fetchRiskIndex);
  const latestDate = riskState.data?.current?.date;
  usePageTitle('Market Contagion: how global stress reaches India');

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Fills the first screen below the navigation bar, with the graph rising from its bottom edge. */}
      <section className="flex min-h-[calc(100svh-57px)] flex-col pt-8 md:pt-10">
        <h1 className="text-3xl font-semibold leading-tight text-ink xl:text-4xl">
          How global market stress reaches India
        </h1>
        <p className="mt-3 max-w-2xl text-soft">
          Contagion is when trouble in one market spreads to others. This project turns daily prices from seven markets
          into one stress score for India, then shows what is behind it.
        </p>
        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          <NeonButton onClick={() => navigate('/dashboard')}>Open the dashboard</NeonButton>
          <NeonButton variant="secondary" onClick={() => navigate('/#guide')}>
            See what it shows
          </NeonButton>
        </div>
        <div className="mt-6 flex flex-1 flex-col pb-3">
          {riskState.data ? (
            <RiskHistoryLine history={riskState.data.history} riskLabel={riskState.data.current?.risk_label} />
          ) : (
            <LoadState state={riskState} name="the risk score" height={252} />
          )}
        </div>
      </section>

      <div className={`${SECTION} ${COLUMNS}`}>
        <section>
          <h2 className={HEADING}>What the score covers</h2>
          <p className="mt-3 text-soft">
            The seven markets are India, the US, the UK, Japan, Germany, Hong Kong and China. The score runs from 0
            (calm) to 100 (extreme), with one for every trading day since 2018.
          </p>
        </section>
        <section>
          <h2 className={HEADING}>Why the prices are not live</h2>
          <p className="mt-3 text-soft">
            Prices come from Yahoo Finance. A day&apos;s closing price is only final once the market has shut, so you
            always see the last full trading day. On weekends and Mondays, that is Friday.
          </p>
          {latestDate && (
            <p className="mt-3 text-soft">
              Newest prices here: <strong className="font-semibold text-ink">{formatLongDate(latestDate)}</strong>
            </p>
          )}
        </section>
      </div>

      <section id="guide" className={`${SECTION} scroll-mt-14`}>
        <h2 className={HEADING}>What each box on the dashboard means</h2>
        <p className="mt-1 text-sm text-muted">Choose a name to open that box. The pictures are from December 2026.</p>
        <div className={`mt-6 ${COLUMNS}`}>
          {DASHBOARD_GUIDE.map((group) => (
            <GuideGroup key={group.question} {...group} />
          ))}
        </div>
      </section>

      <section className={SECTION}>
        <h2 className={HEADING}>How it is built</h2>
        <ol className={`mt-6 ${COLUMNS} lg:grid-cols-4`}>
          {BUILD_STEPS.map((step, index) => (
            <li key={step.title} className="text-sm">
              <h3 className="text-lg font-semibold text-ink">
                <span className="mr-2 font-mono font-medium text-muted">{index + 1}</span>
                {step.title}
              </h3>
              <p className="mt-1 text-soft">{step.text}</p>
              <p className="mt-2 text-muted">{step.tools}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
};

export default HomePage;
