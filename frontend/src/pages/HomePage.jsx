import { Link, useNavigate } from 'react-router-dom';
import { fetchRiskIndex } from '../api/marketApi';
import useApi from '../api/useApi';
import LoadState from '../components/LoadState';
import NeonButton from '../components/NeonButton';
import RiskHistoryLine from '../components/RiskHistoryLine';
import { BUILD_STEPS, DASHBOARD_GUIDE, PRICE_CALENDAR } from './homeContent';
import usePageTitle from './usePageTitle';

const PAGE_WIDTH = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';
const HEADING = 'text-3xl font-semibold leading-tight text-ink';

const formatLongDate = (date) =>
  new Date(`${String(date).slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

const GuideRow = ({ question, image, boxes, isFlipped }) => (
  <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
    <img
      {...image}
      loading="lazy"
      className={`h-auto w-full max-w-lg ${isFlipped ? 'lg:order-last lg:justify-self-end' : ''}`}
    />
    <div>
      <h3 className="text-2xl font-semibold text-ink">{question}</h3>
      <dl className="mt-5 space-y-4">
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
  </div>
);

const HomePage = () => {
  const navigate = useNavigate();
  const riskState = useApi(fetchRiskIndex);
  const latestDate = riskState.data?.current?.date;
  usePageTitle('Market Contagion: how global stress reaches India');

  return (
    <main>
      <section className="pt-14 md:pt-20">
        <div className={PAGE_WIDTH}>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-ink md:text-6xl md:leading-[1.1]">
            How global market stress reaches India
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-soft">
            When one market falls, others often follow. See how much of that stress reaches India, where it comes from,
            and how fast it arrives.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <NeonButton onClick={() => navigate('/dashboard')}>Open the dashboard</NeonButton>
            <NeonButton variant="secondary" onClick={() => navigate('/#guide')}>
              See what it shows
            </NeonButton>
          </div>
        </div>
        <div className="mt-10">
          {riskState.data ? (
            <RiskHistoryLine history={riskState.data.history} riskLabel={riskState.data.current?.risk_label} />
          ) : (
            <div className={PAGE_WIDTH}>
              <LoadState state={riskState} name="the risk score" height={320} />
            </div>
          )}
        </div>
      </section>

      <section className={`${PAGE_WIDTH} grid gap-8 py-20 lg:grid-cols-2 lg:gap-16`}>
        <h2 className={HEADING}>What this project is about</h2>
        <div className="space-y-4 text-lg text-soft">
          <p>
            <strong className="font-semibold text-ink">Contagion</strong> is when trouble in one market spreads to
            others.
          </p>
          <p>
            This project follows <strong className="font-semibold text-ink">seven markets</strong>: India, the US, the
            UK, Japan, Germany, Hong Kong and China.
          </p>
          <p>
            It turns their daily prices into <strong className="font-semibold text-ink">one stress score</strong> for
            India, then shows the reasons behind it.
          </p>
        </div>
      </section>

      <section id="guide" className={`${PAGE_WIDTH} scroll-mt-20 pb-24`}>
        <h2 className={HEADING}>What each box on the dashboard means</h2>
        <p className="mt-3 text-soft">Choose any name to open that box. The pictures are examples from December 2026.</p>
        <div className="mt-12 space-y-20">
          {DASHBOARD_GUIDE.map((row, index) => (
            <GuideRow key={row.question} {...row} isFlipped={index % 2 === 1} />
          ))}
        </div>
      </section>

      <section id="prices" className="scroll-mt-14 border-y border-line bg-panel">
        <div className={`${PAGE_WIDTH} grid items-center gap-10 py-20 lg:grid-cols-2 lg:gap-16`}>
          <div>
            <h2 className={HEADING}>Why the prices are not live</h2>
            <p className="mt-5 text-soft">
              Prices come from Yahoo Finance, a free source. The dashboard uses each day&apos;s closing price, which is
              only final once the market has shut.
            </p>
            <p className="mt-3 text-soft">
              So the newest figures are always from the last full trading day. Weekends and holidays add to the wait.
            </p>
            {latestDate && (
              <p className="mt-6 text-lg text-ink">
                Newest prices here: <strong className="font-semibold">{formatLongDate(latestDate)}</strong>
              </p>
            )}
          </div>

          <table className="w-full table-fixed text-center">
            <caption className="mb-4 text-left text-sm text-muted">Which day&apos;s prices you see, in a normal week</caption>
            <tbody>
              <tr className="text-sm text-muted">
                <th scope="row" className="w-20 pb-3 text-left font-normal sm:w-28">You visit on</th>
                {PRICE_CALENDAR.map((day) => (
                  <td key={day.visit} className="pb-3">{day.visit}</td>
                ))}
              </tr>
              <tr className="border-t border-line">
                <th scope="row" className="pt-3 text-left text-sm font-normal text-muted">You see</th>
                {PRICE_CALENDAR.map((day) => (
                  <td key={day.visit} className={`pt-3 font-semibold ${day.prices === 'Fri' ? 'text-data' : 'text-ink'}`}>
                    {day.prices}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="build" className={`${PAGE_WIDTH} scroll-mt-14 py-20`}>
        <h2 className={HEADING}>How it is built</h2>
        <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {BUILD_STEPS.map((step, index) => (
            <li key={step.title} className="border-t-2 border-line pt-4">
              <h3 className="text-xl font-semibold text-ink">
                <span className="mr-2 font-mono font-medium text-muted">{index + 1}</span>
                {step.title}
              </h3>
              <p className="mt-2 text-soft">{step.text}</p>
              <p className="mt-3 text-sm text-muted">{step.tools}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
};

export default HomePage;
