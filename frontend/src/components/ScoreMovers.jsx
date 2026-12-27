import { useState } from 'react';
import { moverBars } from '../pages/riskComponents';
import ChangeBars from './ChangeBars';
import LoadState from './LoadState';
import RangeButtons from './RangeButtons';
import Section from './Section';

const PERIODS = [
  { label: '1D', name: '1 day', key: '1d' },
  { label: '1W', name: '1 week', key: '1w' },
  { label: '1M', name: '1 month', key: '1m' },
];

const BeforeAndAfter = ({ score, change, periodName }) => (
  <dl role="status" className="mb-5 flex items-end gap-3 border-b border-line pb-4">
    <div>
      <dt className="text-xs text-muted">{periodName} ago</dt>
      <dd className="font-mono text-xl font-medium text-muted sm:text-2xl lg:text-xl xl:text-2xl">{(score - change).toFixed(2)}</dd>
    </div>
    <span aria-hidden="true" className="pb-1 text-lg text-muted">→</span>
    <div>
      <dt className="text-xs text-muted">Now</dt>
      <dd className="font-mono text-xl font-semibold text-ink sm:text-2xl lg:text-xl xl:text-2xl">{score.toFixed(2)}</dd>
    </div>
    <div className="ml-auto text-right">
      <dt className="text-xs text-muted">Change</dt>
      <dd className={`font-mono text-xl font-semibold sm:text-2xl lg:text-xl xl:text-2xl ${change > 0 ? 'text-danger' : 'text-ink'}`}>
        {change > 0 ? '+' : change < 0 ? '−' : ''}
        {Math.abs(change).toFixed(2)}
      </dd>
    </div>
  </dl>
);

const ScoreMovers = ({ state, className }) => {
  const [periodLabel, setPeriodLabel] = useState('1M');
  const period = PERIODS.find((option) => option.label === periodLabel);

  return (
    <Section
      id="movers"
      title="What moved the score"
      className={className}
      actions={
        <RangeButtons
          groupLabel="Period for score changes"
          options={PERIODS}
          selected={periodLabel}
          onSelect={setPeriodLabel}
        />
      }
    >
      <LoadState state={state} name="the score changes" height={260}>
        {({ current }) => {
          const change = current?.context?.changes?.[period.key];
          if (change == null) return <p className="text-sm text-soft">There is not enough data for {period.name}.</p>;
          return (
            <>
              <BeforeAndAfter score={current.risk_index} change={change} periodName={period.name} />
              <ChangeBars
                items={moverBars(current.context.component_changes?.[period.key])}
                loweredTitle="Pulled it down"
                raisedTitle="Pushed it up"
              />
            </>
          );
        }}
      </LoadState>
    </Section>
  );
};

export default ScoreMovers;
